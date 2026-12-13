import Foundation
import Observation

struct RaceWriteRecord: Equatable, Identifiable, Sendable {
    let id: Int
    let name: String
    let value: Int
    let writerThreadId: String
    let seq: Int
    let isVolatile: Bool
}

struct RaceHBEdge: Equatable, Identifiable, Sendable {
    let id: String
    let from: String
    let to: String
    let reason: String
}

struct RaceThreadState: Equatable, Identifiable, Sendable {
    let id: String
    var name: String
    var pc: Int
    var register: Int
    /// Cached plain read of a non-volatile field (pedagogy: stale visibility).
    var staleCache: [String: Int]
    var blockedOn: String?
    var done: Bool
    var lastNote: String
}

@Observable
@MainActor
final class RaceSimEngine {
    private(set) var experiment: RaceExperiment
    private(set) var threads: [RaceThreadState]
    private(set) var shared: [String: Int]
    private(set) var lastWriter: [String: String]
    private(set) var writeLog: [RaceWriteRecord]
    private(set) var hbEdges: [RaceHBEdge]
    private(set) var monitorOwner: [String: String]
    private(set) var log: [String]
    private(set) var outcome: RaceOutcomeKind
    private(set) var outcomeDetail: String
    private(set) var sawStaleRead: Bool
    var useVolatileOverride: Bool

    private var seq = 0
    private var writeId = 0
    private var labelIndex: [String: [String: Int]] = [:]
    private var effectiveVolatile: Set<String> = []
    /// Per-thread last action stamp for hb bookkeeping.
    private var threadStamp: [String: Int] = [:]
    /// Monitor unlock stamps: monitor → seq
    private var unlockStamp: [String: Int] = [:]
    /// Volatile write stamps: name → seq
    private var volatileWriteStamp: [String: Int] = [:]
    /// Latest write seq that happens-before this thread (union of edges).
    private var visibleThrough: [String: Int] = [:]

    init(experiment: RaceExperiment, useVolatileOverride: Bool = false) {
        self.experiment = experiment
        self.useVolatileOverride = useVolatileOverride
        self.threads = []
        self.shared = [:]
        self.lastWriter = [:]
        self.writeLog = []
        self.hbEdges = []
        self.monitorOwner = [:]
        self.log = []
        self.outcome = .running
        self.outcomeDetail = "Pick a thread and step."
        self.sawStaleRead = false
        reset(keepingVolatileOverride: useVolatileOverride)
    }

    func reset(keepingVolatileOverride: Bool? = nil) {
        if let keepingVolatileOverride {
            useVolatileOverride = keepingVolatileOverride
        }
        effectiveVolatile = experiment.volatileNames
        if useVolatileOverride {
            effectiveVolatile.formUnion(experiment.volatileToggleFields)
        }
        shared = experiment.initialShared
        lastWriter = [:]
        writeLog = []
        hbEdges = []
        monitorOwner = [:]
        log = ["Reset · \(experiment.title)"]
        outcome = .running
        outcomeDetail = experiment.whatToTry
        sawStaleRead = false
        seq = 0
        writeId = 0
        unlockStamp = [:]
        volatileWriteStamp = [:]
        visibleThrough = [:]
        threadStamp = [:]
        labelIndex = [:]
        threads = experiment.threads.map { prog in
            labelIndex[prog.id] = Self.buildLabels(prog.instructions)
            return RaceThreadState(
                id: prog.id,
                name: prog.name,
                pc: 0,
                register: 0,
                staleCache: [:],
                blockedOn: nil,
                done: false,
                lastNote: "Ready"
            )
        }
        for t in threads {
            visibleThrough[t.id] = 0
            threadStamp[t.id] = 0
        }
        for (name, value) in shared {
            recordWrite(name: name, value: value, threadId: "init", isVolatile: effectiveVolatile.contains(name), silent: true)
        }
    }

    func setVolatileOverride(_ on: Bool) {
        guard experiment.allowsVolatileToggle else { return }
        reset(keepingVolatileOverride: on)
    }

    var programsById: [String: RaceThreadProgram] {
        Dictionary(uniqueKeysWithValues: experiment.threads.map { ($0.id, $0) })
    }

    func currentInstruction(threadId: String) -> String {
        guard let prog = programsById[threadId],
              let t = threads.first(where: { $0.id == threadId }),
              !t.done,
              t.pc < prog.instructions.count
        else { return "done" }
        return Self.describe(prog.instructions[t.pc])
    }

    @discardableResult
    func step(threadId: String) -> Bool {
        guard outcome != .deadlock else { return false }
        guard let idx = threads.firstIndex(where: { $0.id == threadId }) else { return false }
        if threads[idx].done {
            appendLog("\(threads[idx].name) already finished")
            return false
        }

        // Clear block if we can acquire now
        if let mon = threads[idx].blockedOn {
            if monitorOwner[mon] == nil || monitorOwner[mon] == threadId {
                threads[idx].blockedOn = nil
            } else {
                appendLog("\(threads[idx].name) still blocked on lock \(mon)")
                refreshOutcome()
                return false
            }
        }

        guard let prog = programsById[threadId] else { return false }
        var pc = threads[idx].pc
        // Skip labels automatically
        while pc < prog.instructions.count {
            if case .label = prog.instructions[pc] {
                pc += 1
                continue
            }
            break
        }
        threads[idx].pc = pc
        guard pc < prog.instructions.count else {
            threads[idx].done = true
            threads[idx].lastNote = "Done"
            appendLog("\(threads[idx].name) finished")
            refreshOutcome()
            return true
        }

        let inst = prog.instructions[pc]
        let ok = execute(inst, threadIndex: idx)
        if ok {
            // advance unless jump already moved pc
            if threads[idx].pc == pc {
                threads[idx].pc = pc + 1
            }
            // mark done if past end
            if let p = programsById[threadId], threads[idx].pc >= p.instructions.count {
                threads[idx].done = true
                threads[idx].lastNote = "Done"
            }
        }
        detectDeadlock()
        refreshOutcome()
        return ok
    }

    func runAll(maxSteps: Int = 200) {
        var steps = 0
        while steps < maxSteps {
            if threads.allSatisfy(\.done) { break }
            if outcome == .deadlock { break }
            var progressed = false
            for t in threads where !t.done {
                if step(threadId: t.id) { progressed = true }
                steps += 1
                if steps >= maxSteps { break }
            }
            if !progressed { break }
        }
        refreshOutcome()
    }

    // MARK: - Execute

    private func execute(_ inst: RaceInstruction, threadIndex: Int) -> Bool {
        let tid = threads[threadIndex].id
        let name = threads[threadIndex].name
        bump(tid)

        switch inst {
        case .yieldComment(let text):
            threads[threadIndex].lastNote = text
            appendLog("\(name): \(text)")
            return true

        case .label:
            return true

        case .setRegister(let v):
            threads[threadIndex].register = v
            threads[threadIndex].lastNote = "register = \(v)"
            appendLog("\(name) set register=\(v)")
            return true

        case .addToRegister(let d):
            threads[threadIndex].register += d
            threads[threadIndex].lastNote = "register += \(d) → \(threads[threadIndex].register)"
            appendLog("\(name) register=\(threads[threadIndex].register)")
            return true

        case .readShared(let varName):
            return performRead(varName, threadIndex: threadIndex, forceVolatile: false)

        case .volatileRead(let varName):
            return performRead(varName, threadIndex: threadIndex, forceVolatile: true)

        case .writeShared(let varName, let value):
            return performWrite(varName, value: value, threadIndex: threadIndex, forceVolatile: false)

        case .volatileWrite(let varName, let value):
            return performWrite(varName, value: value, threadIndex: threadIndex, forceVolatile: true)

        case .writeSharedFromRegister(let varName):
            let value = threads[threadIndex].register
            return performWrite(varName, value: value, threadIndex: threadIndex, forceVolatile: false)

        case .lock(let mon):
            if let owner = monitorOwner[mon], owner != tid {
                threads[threadIndex].blockedOn = mon
                threads[threadIndex].lastNote = "BLOCKED waiting for \(mon)"
                appendLog("\(name) BLOCKED on lock \(mon) (held by \(owner))")
                return false
            }
            monitorOwner[mon] = tid
            // acquire hb from prior unlock
            if let u = unlockStamp[mon] {
                visibleThrough[tid] = max(visibleThrough[tid] ?? 0, u)
                addEdge(from: "unlock \(mon)", to: "\(name) lock \(mon)", reason: "unlock → later lock")
            }
            threads[threadIndex].lastNote = "locked \(mon)"
            appendLog("\(name) LOCK \(mon)")
            return true

        case .unlock(let mon):
            guard monitorOwner[mon] == tid else {
                threads[threadIndex].lastNote = "unlock ignored (not owner)"
                appendLog("\(name) unlock \(mon) ignored")
                return true
            }
            monitorOwner[mon] = nil
            unlockStamp[mon] = seq
            threads[threadIndex].lastNote = "unlocked \(mon)"
            appendLog("\(name) UNLOCK \(mon)")
            // wake: nothing automatic; next step retries
            return true

        case .compareAndSetIncrement(let varName):
            let expected = threads[threadIndex].register
            let current = shared[varName] ?? 0
            if current == expected {
                let next = expected + 1
                _ = performWrite(varName, value: next, threadIndex: threadIndex, forceVolatile: effectiveVolatile.contains(varName))
                threads[threadIndex].register = 1
                threads[threadIndex].lastNote = "CAS \(varName): \(expected)→\(next) OK"
                appendLog("\(name) CAS OK \(varName)=\(next)")
            } else {
                threads[threadIndex].register = 0
                threads[threadIndex].lastNote = "CAS \(varName) FAIL (saw \(current), expected \(expected))"
                appendLog("\(name) CAS FAIL \(varName) expected \(expected) was \(current)")
            }
            return true

        case .jumpIfRegisterEquals(let value, let target):
            if threads[threadIndex].register == value {
                if let dest = labelIndex[tid]?[target] {
                    threads[threadIndex].pc = dest
                    threads[threadIndex].lastNote = "jump → \(target)"
                    appendLog("\(name) jump → \(target)")
                    return true
                }
                appendLog("\(name) missing label \(target)")
            } else {
                threads[threadIndex].lastNote = "no jump (register=\(threads[threadIndex].register))"
            }
            return true
        }
    }

    private func performRead(_ varName: String, threadIndex: Int, forceVolatile: Bool) -> Bool {
        let tid = threads[threadIndex].id
        let name = threads[threadIndex].name
        let isVol = forceVolatile || effectiveVolatile.contains(varName)
        let latest = shared[varName] ?? 0
        let latestSeq = writeLog.last(where: { $0.name == varName })?.seq ?? 0

        if isVol {
            if let vs = volatileWriteStamp[varName] {
                visibleThrough[tid] = max(visibleThrough[tid] ?? 0, vs)
                addEdge(from: "volatile write \(varName)", to: "\(name) volatile read", reason: "volatile write → later read")
            }
            threads[threadIndex].register = latest
            threads[threadIndex].staleCache.removeValue(forKey: varName)
            threads[threadIndex].lastNote = "vol-read \(varName)=\(latest)"
            appendLog("\(name) VOL_READ \(varName)=\(latest)")
            return true
        }

        // Plain read: if we cannot see latest write via hb, may return stale.
        let canSeeLatest = latestSeq <= (visibleThrough[tid] ?? 0) || latestSeq == 0 || writeLog.isEmpty
            || writeLog.last(where: { $0.name == varName })?.writerThreadId == tid

        if canSeeLatest {
            threads[threadIndex].register = latest
            threads[threadIndex].staleCache[varName] = latest
            threads[threadIndex].lastNote = "read \(varName)=\(latest)"
            appendLog("\(name) READ \(varName)=\(latest)")
        } else {
            // Pedagogy: keep first cached value if present, else previous write.
            let stale: Int
            if let cached = threads[threadIndex].staleCache[varName] {
                stale = cached
            } else if let prev = writeLog.dropLast().last(where: { $0.name == varName }) {
                stale = prev.value
            } else {
                // First observation: cache latest but mark that later updates may stale
                stale = latest
            }
            // On first read before any remote write, cache current; after remote write without hb, reuse cache.
            if threads[threadIndex].staleCache[varName] == nil {
                threads[threadIndex].staleCache[varName] = latest
                threads[threadIndex].register = latest
                threads[threadIndex].lastNote = "read \(varName)=\(latest) (cached)"
                appendLog("\(name) READ \(varName)=\(latest) · cached for later stale demo")
            } else if stale != latest {
                sawStaleRead = true
                threads[threadIndex].register = stale
                threads[threadIndex].lastNote = "STALE read \(varName)=\(stale) (latest \(latest))"
                appendLog("\(name) STALE READ \(varName)=\(stale) · sim chose stale (latest=\(latest), no happens-before)")
            } else {
                threads[threadIndex].register = latest
                threads[threadIndex].lastNote = "read \(varName)=\(latest)"
                appendLog("\(name) READ \(varName)=\(latest)")
            }
        }
        return true
    }

    private func performWrite(_ varName: String, value: Int, threadIndex: Int, forceVolatile: Bool) -> Bool {
        let tid = threads[threadIndex].id
        let name = threads[threadIndex].name
        let isVol = forceVolatile || effectiveVolatile.contains(varName)
        recordWrite(name: varName, value: value, threadId: tid, isVolatile: isVol, silent: false)
        if isVol {
            volatileWriteStamp[varName] = seq
            addEdge(from: "\(name) volatile write \(varName)", to: "later volatile reads", reason: "volatile write")
        }
        // Holding a monitor: later unlock will publish; also treat lock-held writes as ordered for holder
        visibleThrough[tid] = max(visibleThrough[tid] ?? 0, seq)
        threads[threadIndex].lastNote = "\(isVol ? "vol-" : "")write \(varName)=\(value)"
        appendLog("\(name) \(isVol ? "VOL_WRITE" : "WRITE") \(varName)=\(value)")
        return true
    }

    private func recordWrite(name: String, value: Int, threadId: String, isVolatile: Bool, silent: Bool) {
        seq += 1
        writeId += 1
        shared[name] = value
        lastWriter[name] = threadId
        writeLog.append(RaceWriteRecord(id: writeId, name: name, value: value, writerThreadId: threadId, seq: seq, isVolatile: isVolatile))
        if !silent {
            // no-op beyond log in caller
        }
    }

    // MARK: - Outcome

    private func refreshOutcome() {
        if outcome == .deadlock { return }

        let anyBlocked = threads.contains { $0.blockedOn != nil }
        let allDone = threads.allSatisfy(\.done)

        if anyBlocked && !allDone {
            // If every non-done thread is blocked → possible deadlock handled elsewhere
            let active = threads.filter { !$0.done }
            if !active.isEmpty && active.allSatisfy({ $0.blockedOn != nil }) {
                outcome = .deadlock
                outcomeDetail = "Every live thread is waiting on a lock."
                return
            }
            outcome = .blocked
            outcomeDetail = threads.compactMap { t in t.blockedOn.map { "\(t.name) waits for \($0)" } }.joined(separator: "; ")
            return
        }

        if sawStaleRead && experiment.id == "e2-visibility" && !useVolatileOverride {
            outcome = .staleRead
            outcomeDetail = "Worker kept a stale running flag. Enable Volatile and Reset to fix."
            return
        }

        if allDone {
            switch experiment.evaluate {
            case .expectShared(let key, let expected, let failAs):
                let actual = shared[key] ?? Int.min
                if actual == expected {
                    outcome = .ok
                    outcomeDetail = "\(key)=\(actual) as expected. \(experiment.reveal)"
                } else {
                    outcome = failAs
                    outcomeDetail = "\(key)=\(actual), expected \(expected). \(experiment.reveal)"
                }
            case .none:
                if experiment.id == "e2-visibility" {
                    let worker = threads.first { $0.id == "W" }
                    if useVolatileOverride, worker?.done == true, shared["running"] == 0 {
                        outcome = .ok
                        outcomeDetail = experiment.reveal
                    } else if worker?.done == true {
                        outcome = .ok
                        outcomeDetail = "Worker exited. \(experiment.reveal)"
                    } else {
                        outcome = .finished
                        outcomeDetail = experiment.reveal
                    }
                } else {
                    outcome = .finished
                    outcomeDetail = experiment.reveal
                }
            }
            return
        }

        outcome = .running
        if outcomeDetail.isEmpty {
            outcomeDetail = experiment.whatToTry
        }
    }

    private func detectDeadlock() {
        // Simple: all non-done threads blocked on monitors held by others in the set
        let waiting = threads.filter { !$0.done && $0.blockedOn != nil }
        guard waiting.count >= 2 else { return }
        var holdWait: [String: String] = [:]
        for t in waiting {
            if let mon = t.blockedOn, let owner = monitorOwner[mon] {
                holdWait[t.id] = owner
            }
        }
        // cycle check
        for start in holdWait.keys {
            var seen = Set<String>()
            var cur: String? = start
            while let c = cur {
                if seen.contains(c) {
                    outcome = .deadlock
                    outcomeDetail = "Lock-order cycle detected."
                    appendLog("DEADLOCK detected")
                    return
                }
                seen.insert(c)
                cur = holdWait[c]
            }
        }
    }

    // MARK: - Helpers

    private func bump(_ tid: String) {
        seq += 1
        threadStamp[tid] = seq
    }

    private func addEdge(from: String, to: String, reason: String) {
        let id = "\(from)->\(to)->\(reason)->\(hbEdges.count)"
        if hbEdges.contains(where: { $0.from == from && $0.to == to && $0.reason == reason }) { return }
        hbEdges.append(RaceHBEdge(id: id, from: from, to: to, reason: reason))
    }

    private func appendLog(_ line: String) {
        log.append(line)
        if log.count > 80 { log.removeFirst(log.count - 80) }
    }

    private static func buildLabels(_ instructions: [RaceInstruction]) -> [String: Int] {
        var map: [String: Int] = [:]
        for (i, inst) in instructions.enumerated() {
            if case .label(let name) = inst {
                map[name] = i
            }
        }
        return map
    }

    static func describe(_ inst: RaceInstruction) -> String {
        switch inst {
        case .readShared(let n): return "READ \(n)"
        case .writeShared(let n, let v): return "WRITE \(n)=\(v)"
        case .writeSharedFromRegister(let n): return "WRITE \(n)=register"
        case .addToRegister(let d): return "register += \(d)"
        case .setRegister(let v): return "register = \(v)"
        case .volatileRead(let n): return "VOL_READ \(n)"
        case .volatileWrite(let n, let v): return "VOL_WRITE \(n)=\(v)"
        case .lock(let m): return "LOCK \(m)"
        case .unlock(let m): return "UNLOCK \(m)"
        case .compareAndSetIncrement(let n): return "CAS_INC \(n)"
        case .jumpIfRegisterEquals(let v, let t): return "JUMP if reg==\(v) → \(t)"
        case .label(let n): return ":\(n)"
        case .yieldComment(let t): return "// \(t)"
        }
    }
}

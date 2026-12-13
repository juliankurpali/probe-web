import Foundation

/// Discrete instructions for the educational concurrency simulator (not JVM bytecode).
enum RaceInstruction: Equatable, Sendable {
    case readShared(String)
    case writeShared(String, Int)
    case writeSharedFromRegister(String)
    case addToRegister(Int)
    case setRegister(Int)
    case volatileRead(String)
    case volatileWrite(String, Int)
    case lock(String)
    case unlock(String)
    /// CAS increment: expected = register, new = register + 1.
    /// Success → shared updated, register = 1. Failure → register = 0.
    case compareAndSetIncrement(String)
    case jumpIfRegisterEquals(Int, targetLabel: String)
    case label(String)
    case yieldComment(String)
}

struct RaceThreadProgram: Identifiable, Equatable, Sendable {
    let id: String
    let name: String
    let instructions: [RaceInstruction]
}

enum RaceOutcomeKind: String, Equatable, Sendable {
    case running = "RUNNING"
    case ok = "OK"
    case lostUpdate = "LOST UPDATE"
    case staleRead = "STALE READ"
    case blocked = "BLOCKED"
    case deadlock = "DEADLOCK"
    case finished = "FINISHED"
}

struct RaceExperiment: Identifiable, Equatable, Sendable {
    let id: String
    let title: String
    let teachingPoint: String
    let whatToTry: String
    let reveal: String
    let chapterHook: String
    let initialShared: [String: Int]
    let volatileNames: Set<String>
    let threads: [RaceThreadProgram]
    let evaluate: RaceEvaluateKind
    /// When true, UI offers a volatile toggle that upgrades named fields.
    let allowsVolatileToggle: Bool
    let volatileToggleFields: Set<String>
}

enum RaceEvaluateKind: Equatable, Sendable {
    case expectShared(String, Int, failAs: RaceOutcomeKind)
    case none
}

enum RaceLabCatalog {
    static let topicId = "java.concurrency-jmm"

    static let experiments: [RaceExperiment] = [
        lostUpdate,
        visibilityFlag,
        atomicCAS,
        synchronizedHandoff
    ]

    static func experiment(id: String) -> RaceExperiment? {
        experiments.first { $0.id == id }
    }

    private static let lostUpdate = RaceExperiment(
        id: "e1-lost-update",
        title: "Lost update (count++)",
        teachingPoint: "count++ is read, add, write. Interleave mid-update and one increment vanishes.",
        whatToTry: "Step A through READ, then step B through READ, then finish both writes. Watch count stay at 1 instead of 2.",
        reveal: "Both threads read 0, both write 1. Atomicity failed. Fix paths: lock around the RMW, or CAS (next experiment).",
        chapterHook: "Chapter §2 atomicity / §7 CAS",
        initialShared: ["count": 0],
        volatileNames: [],
        threads: [
            RaceThreadProgram(id: "A", name: "Thread A", instructions: [
                .yieldComment("count++ as three steps"),
                .readShared("count"),
                .addToRegister(1),
                .writeSharedFromRegister("count")
            ]),
            RaceThreadProgram(id: "B", name: "Thread B", instructions: [
                .yieldComment("count++ as three steps"),
                .readShared("count"),
                .addToRegister(1),
                .writeSharedFromRegister("count")
            ])
        ],
        evaluate: .expectShared("count", 2, failAs: .lostUpdate),
        allowsVolatileToggle: false,
        volatileToggleFields: []
    )

    private static let visibilityFlag = RaceExperiment(
        id: "e2-visibility",
        title: "Visibility (stop flag)",
        teachingPoint: "Without a happens-before edge, a reader may keep seeing a stale flag forever in this sim.",
        whatToTry: "Step Worker once (it may cache running=1). Step Controller to write 0. Step Worker again. Then enable Volatile and Reset.",
        reveal: "A volatile write happens-before a later volatile read of the same field, so the worker must see 0. Plain reads can keep a stale snapshot the sim chose on purpose.",
        chapterHook: "Chapter §3 happens-before / §4 volatile",
        initialShared: ["running": 1],
        volatileNames: [],
        threads: [
            RaceThreadProgram(id: "W", name: "Worker", instructions: [
                .label("loop"),
                .readShared("running"),
                .jumpIfRegisterEquals(0, targetLabel: "done"),
                .yieldComment("doWork()"),
                .jumpIfRegisterEquals(1, targetLabel: "loop"),
                .label("done"),
                .yieldComment("exited loop")
            ]),
            RaceThreadProgram(id: "C", name: "Controller", instructions: [
                .writeShared("running", 0)
            ])
        ],
        evaluate: .none,
        allowsVolatileToggle: true,
        volatileToggleFields: ["running"]
    )

    private static let atomicCAS = RaceExperiment(
        id: "e3-cas",
        title: "Atomic increment (CAS)",
        teachingPoint: "CAS fails if the cell changed; retry with a fresh read restores atomicity.",
        whatToTry: "Interleave so both threads read 0. Let A CAS succeed, then B fail and retry. Final count should be 2.",
        reveal: "Failed CAS forces a reread. Unlike a blind write-from-register, you cannot clobber a newer value.",
        chapterHook: "Chapter §7 Atomics and CAS",
        initialShared: ["count": 0],
        volatileNames: ["count"],
        threads: [
            RaceThreadProgram(id: "A", name: "Thread A", instructions: [
                .label("retry"),
                .readShared("count"),
                .compareAndSetIncrement("count"),
                .jumpIfRegisterEquals(0, targetLabel: "retry")
            ]),
            RaceThreadProgram(id: "B", name: "Thread B", instructions: [
                .label("retry"),
                .readShared("count"),
                .compareAndSetIncrement("count"),
                .jumpIfRegisterEquals(0, targetLabel: "retry")
            ])
        ],
        evaluate: .expectShared("count", 2, failAs: .lostUpdate),
        allowsVolatileToggle: false,
        volatileToggleFields: []
    )

    private static let synchronizedHandoff = RaceExperiment(
        id: "e4-sync-handoff",
        title: "Synchronized handoff",
        teachingPoint: "Unlock happens-before a later lock of the same monitor, so B must see A's write.",
        whatToTry: "Step Publisher: lock → write x=42 → unlock. Then Reader: lock → read x. Compare with forcing Reader first (it blocks).",
        reveal: "Program order plus unlock→lock gives a happens-before edge from the write to B's read.",
        chapterHook: "Chapter §3 happens-before / §5 synchronized",
        initialShared: ["x": 0],
        volatileNames: [],
        threads: [
            RaceThreadProgram(id: "A", name: "Publisher", instructions: [
                .lock("m"),
                .writeShared("x", 42),
                .unlock("m")
            ]),
            RaceThreadProgram(id: "B", name: "Reader", instructions: [
                .lock("m"),
                .readShared("x"),
                .unlock("m")
            ])
        ],
        evaluate: .expectShared("x", 42, failAs: .staleRead),
        allowsVolatileToggle: false,
        volatileToggleFields: []
    )
}

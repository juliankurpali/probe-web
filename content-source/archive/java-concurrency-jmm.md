# Java Concurrency and the Java Memory Model

**Pilot chapter · Engineer OS**  
**Audience:** you, shipping Spring / backend services  
**Default version:** Java 21. Java 17 notes where APIs differ. JDK 24 called out for virtual-thread pinning.  
**Estimated read:** about 50 minutes  
**Status:** narrative approved by Julian 2026-12-13 · published to Learning Center JSON + SQLite (`java.concurrency-jmm`, content_version bumped) · lab not built yet

You are not here to memorize interview flashcards. You are here so that the next time a counter undercounts in production, a feature flag never flips, or a thread pool eats the heap, you can reason from the contract the JVM actually gives you.

Hard claims were checked against JLS §17, OpenJDK JEPs, and official JDK / Spring docs. Guidance is labeled as guidance. Invented behavior is out.

**How to use this chapter:** each major section starts with a real problem, then internals, then code you can follow line by line, then a timeline, then "where this bites in a backend," then misconceptions and trade-offs, then a couple of questions that need understanding (answers at the end). Progress markers tell you how far you are.

---

## Progress map

| Marker | Section | What you should be able to do after it |
| --- | --- | --- |
| ▢ 1/12 | Shared heap reality | Explain process vs thread and concurrency vs parallelism in one breath |
| ▢ 2/12 | Three failure modes | Separate atomicity, visibility, and ordering on a bug report |
| ▢ 3/12 | JMM + happens-before | Draw a happens-before edge for a lock handoff |
| ▢ 4/12 | volatile | Fix a stop flag and explain what volatile does *not* do |
| ▢ 5/12 | synchronized | Protect an invariant and know what unlock buys you |
| ▢ 6/12 | ReentrantLock | Choose synchronized vs ReentrantLock for a service |
| ▢ 7/12 | CAS / atomics | Trace a CAS retry and pick AtomicLong vs LongAdder |
| ▢ 8/12 | Deadlocks | Spot lock-order inversion in a dump |
| ▢ 9/12 | Executors | Build a bounded pool with backpressure |
| ▢ 10/12 | CompletableFuture | Compose async work and observe exceptional completion correctly |
| ▢ 11/12 | Virtual threads | Use virtual threads without pinning / pool traps |
| ▢ 12/12 | Decision guide | Pick a tool for a production scenario |

---

## 1/12 · Shared heap reality

### The problem

Your Spring Boot process handles many HTTP requests at once. Those requests share one JVM. They can all touch the same `OrderService` bean, the same in-memory cache, the same `AtomicLong` metrics field. That is powerful. It is also why one careless field becomes a production incident.

### Internals, step by step

1. An OS **process** owns an address space. Two JVM processes do not share Java objects. They talk through the network, files, or a database.
2. Inside one process, a **thread** is a unit of execution with its own call stack (locals, return addresses).
3. On Java 21 you meet two kinds of `java.lang.Thread`:
   - **Platform thread:** backed by an OS thread. Relatively expensive; large stack reserved by the OS.
   - **Virtual thread:** scheduled by the JDK onto a small set of **carrier** platform threads. Cheap to create; stack data lives on the Java heap and can grow and shrink.
4. All threads in the process see the same heap. Object references are just values that point into that shared heap.

```mermaid
flowchart TB
  subgraph JVM["One JVM process (your Spring Boot app)"]
    Heap["Shared heap: beans, caches, entity graphs"]
    PT["Platform threads (Tomcat workers, or carriers)"]
    VT["Many virtual threads (optional, Java 21+)"]
    VT --> PT
    PT --> Heap
  end
  Client["HTTP clients"] --> JVM
```

**Java 17 callout:** no virtual threads in the standard API. Same shared-heap story; you size platform thread pools carefully.

### Concurrency vs parallelism (why the words matter)

**Concurrency:** many tasks *in progress*. Steps interleave. One core can still be concurrent by switching.

**Parallelism:** many tasks *at the same wall-clock time*, which needs multiple cores.

Backend truth: most request work is waiting on DB or HTTP. You need concurrency (many requests in flight). Parallelism of CPU is a separate optimization. Virtual threads help the first problem; they do not make a tight CPU loop finish sooner by magic.

### Backend scenario

A payment service bean holds `private Map<String, Session> sessions = new HashMap<>()`. Every request thread mutates it. Under load you get `ConcurrentModificationException` or silently corrupted entries. The bug is not "HashMap is bad." The bug is shared mutable state without a protocol.

### Misconceptions

- "Threads have their own memory, so my fields are private." Wrong: fields live on objects on the shared heap. Locals on the stack are private; object state is not.
- "More threads always means faster." Wrong: past a point you pay in context switches, memory, and lock contention.

### Trade-offs

| Choice | Upside | Cost |
| --- | --- | --- |
| Share mutable state in-process | Fast, simple for one node | Needs a concurrency protocol |
| Share nothing (immutable / message passing) | Easier reasoning | More copying or more infrastructure |
| Multi-process / multi-pod | Isolation, scale-out | No shared heap; design for distributed state |

### Check your understanding

1. A method parameter `User u` is reassigned inside the method to `new User(...)`. Does the caller see the new object? Why?
2. You enable virtual threads. A CPU-bound JSON transform still takes 200 ms on one core. Should you expect that number to drop just because the thread is virtual?

*(Answers: §Answers)*

---

## 2/12 · Three failure modes

Before tools, name the failure. Production bugs mix these; your fix must match the mode.

### 1) Atomicity

**Problem:** you believed one Java statement was one step.

```java
count++; // looks atomic. It is not.
```

Roughly three steps: read `count`, add one, write `count`. Two threads can both read `5`, both write `6`. One increment is gone.

### 2) Visibility

**Problem:** thread A wrote. Thread B still reads the old value.

CPUs cache. Compilers hoist reads. The Java Memory Model only *requires* B to see A's write when there is a happens-before edge from that write to B's read. Without it, "eventually" is not a guarantee. "Never" is allowed.

### 3) Ordering

**Problem:** instructions appear reordered across threads.

Within one thread, you still see a coherent story for that thread's own actions (program order in the model). Across threads, the model allows outcomes that feel rearranged unless a happens-before edge forbids them.

### Timeline of a lost update

```text
Time →
Thread A:  READ count(=5)     ADD 6          WRITE count=6
Thread B:            READ count(=5)   ADD 6          WRITE count=6
Result: count is 6, not 7. One update vanished.
```

### Backend scenario

Two checkout requests both apply a loyalty point increment on an in-memory `CustomerStats` bean. Overnight metrics disagree with the ledger. Atomicity failure, not "bad math."

### Misconception

"If I make the field volatile, count++ is safe." Wrong: volatile helps visibility and ordering for that field's individual reads/writes. It does not fuse read-modify-write into one atomic action.

### Trade-off

Coarse locking (one big lock) restores atomicity of large critical sections but kills throughput. Fine-grained atomics scale better for single counters but do not protect multi-field invariants.

### Check

3. You see a `boolean ready` flip to true in logs from thread A, but thread B's loop never exits. Which failure mode is the first suspect, and what is the second thing you check after the field modifiers?

---

## 3/12 · JMM and happens-before (deep)

### The problem

You synchronize "sometimes" and still see impossible states: a non-null object whose fields look default; a flag that never flips; two booleans that "cannot" both be true. The JVM is not haunted. You are outside the contract.

### What the JMM is

The **Java Memory Model** (JLS Chapter 17) is the legal rulebook for which executions are allowed. It is not a diagram of your CPU cache. It defines:

- **Actions:** reads, writes, locks, unlocks, volatile accesses, thread start/join, and more.
- **Happens-before (hb):** a partial order over actions.
- **Data race:** conflicting accesses to the same variable (at least one write) from different threads with no happens-before between them.
- **The promise you rely on:** if a program is correctly synchronized (every sequentially consistent execution is free of data races), then all executions appear **sequentially consistent**: there is some global order of actions consistent with program order. That is the DRF-SC style guarantee in the JLS.

Practical translation: eliminate data races with a real protocol, and you stop reasoning about exotic reorderings.

### Happens-before rules you will actually use

From JLS 17.4.5 and the `java.util.concurrent` package summary:

1. **Program order:** in one thread, each action happens-before later actions in that thread.
2. **Monitor unlock → later lock:** unlocking monitor `m` happens-before every subsequent lock of the same `m`.
3. **Volatile write → later read:** a write to volatile field `v` happens-before every subsequent read of `v`.
4. **Start:** calling `t.start()` happens-before any action in `t`.
5. **Join:** all actions in `t` happen-before another thread successfully returns from `t.join()`.
6. **Transitivity:** if hb(A,B) and hb(B,C) then hb(A,C).

Library edges you lean on in backends:

- Actions before putting into a concurrent collection happen-before actions after a successful take/access of that element in another thread.
- Actions before submitting a task to an `Executor` happen-before the task runs.
- Actions of a `Future`'s computation happen-before actions after a successful `Future.get()`.
- `Lock.unlock` happens-before a later successful `Lock.lock` on the same lock (same idea for Semaphore release/acquire, CountDownLatch, and friends).

### Walkthrough: lock handoff

```java
class ConfigBox {
    private final Object lock = new Object();
    private String url; // guarded by lock

    void publish(String u) {
        synchronized (lock) {   // (1) lock
            url = u;            // (2) write
        }                       // (3) unlock
    }

    String read() {
        synchronized (lock) {   // (4) lock (later)
            return url;         // (5) read
        }
    }
}
```

Line by line:

- (1) Thread A acquires the monitor.
- (2) A writes `url`. Program order: hb(1,2) and hb(2,3).
- (3) A unlocks. JLS: unlock happens-before every *subsequent* lock of the same monitor.
- (4) Thread B locks later. So hb(3,4).
- (5) B reads. Transitivity: hb(2,5). B must see A's write (unless a still-later write intervened).

```mermaid
sequenceDiagram
  participant A as Thread A
  participant M as Monitor
  participant B as Thread B
  A->>M: lock
  A->>A: url = "https://..."
  A->>M: unlock
  Note over M: unlock hb later lock
  B->>M: lock
  B->>B: read url (sees the write)
  B->>M: unlock
```

### What a data race looks like

```java
// Broken: write and read of shared with no hb edge
class Broken {
    boolean ready;
    int payload;

    void writer() {
        payload = 42;  // (W1)
        ready = true;  // (W2)
    }

    void reader() {
        if (ready) {           // (R1)
            use(payload);      // (R2) may still see 0
        }
    }
}
```

There is no synchronization. The read of `ready` is not ordered with the writes by happens-before. The model allows the reader to see `ready == true` and still see `payload == 0` (reordering / visibility). Fix patterns: make `ready` volatile (volatile write of true happens-before later volatile read, and program order puts payload write before that volatile write in the writer), or synchronize both sides on the same lock, or put both fields in an immutable object published safely.

### Backend scenario

A cache warmup thread fills a `HashMap`, then sets `warm = true`. Request threads spin on `warm` then read the map. Without a happens-before edge, request threads can see `warm == true` and still observe a map that looks empty or half-filled. This is an unsafe publication bug, not a "slow warmup."

### Misconceptions

- "Happens-before means wall-clock time." Wrong: it is a visibility/ordering relation in the model, not a stopwatch.
- "volatile makes the whole object thread-safe." Wrong: it orders that field's accesses; other fields need their own story.
- "No data race means my business logic is correct." Wrong: you can still have atomicity bugs at a higher level (two locked operations that should have been one critical section).

### Trade-offs

Reasoning with happens-before is precise but abstract. Prefer high-level tools (`ConcurrentHashMap`, executors, atomics) whose documented edges you can quote, instead of inventing volatile protocols for every field.

### Check

4. Thread A writes fields of an object, then stores the reference into a `ConcurrentHashMap`. Thread B does `map.get(key)` and reads the fields. Why is that usually safe without making every field volatile?
5. Why is "I synchronized in the writer only" not enough?

---

## 4/12 · volatile (deep)

### The problem

You add a graceful shutdown flag. Admin hits stop. Workers spin forever. Logs show `running = false` on the admin thread. Worker threads never leave the loop. Especially with a tiny loop body, the JIT is allowed to read `running` once and reuse that value when nothing establishes a happens-before edge to a later read.

### What volatile guarantees (JLS)

- A **write** to a volatile field happens-before every **subsequent read** of that same field.
- Reads and writes of that field are volatile actions (no word tearing for `long`/`double` the way non-volatile 64-bit values historically allowed).
- Surrounding code cannot be reordered *across* that volatile access in ways that would break the happens-before story the JLS defines.

### What volatile does not guarantee

- Mutual exclusion. Two threads can execute around the field freely.
- Atomic read-modify-write. `volatileCount++` still loses updates.

### Code: stop flag, line by line

```java
final class Worker implements Runnable {
    // (1) volatile: each write/read participates in hb
    private volatile boolean running = true;

    @Override
    public void run() {
        // (2) each iteration performs a volatile read of running
        while (running) {
            doWork(); // (3) ordinary work
        }
    }

    // (4) called from a request thread / actuator endpoint
    void stop() {
        running = false; // (5) volatile write
    }
}
```

- (1) Without `volatile`, the JMM does not require workers to ever see the write from `stop()`.
- (2) The loop condition is a volatile read. After (5) becomes "subsequent" in synchronization order, that read must see the write (or a later write).
- (3) `doWork()` can be anything; if it blocks forever, stopping the flag still will not help until it returns.
- (4)–(5) The publishing thread's write is the release side of the volatile handshake.

### Timeline

```text
Admin thread:     ...  WRITE running=false (volatile)
Worker thread:  READ running=true ... READ running=false → exit loop
                 \________________ hb (volatile write → later read) ______/
```

### Safe publication with volatile

```java
final class EndpointHolder {
    static final class Endpoint {
        final String host; // (1) final after ctor
        final int port;
        Endpoint(String host, int port) {
            this.host = host; // (2)
            this.port = port;
        }
    }

    private volatile Endpoint endpoint; // (3)

    void publish(String host, int port) {
        endpoint = new Endpoint(host, port); // (4) ctor writes, then volatile write of ref
    }

    Endpoint get() {
        return endpoint; // (5) volatile read of ref
    }
}
```

- (1)–(2) Final fields have their own freeze rules (JLS 17.5): after the constructor finishes without letting `this` escape, readers that see the reference see the finals correctly under the final-field rules.
- (3)–(5) The volatile write of the reference happens-before a later volatile read. A reader that observes non-null also sees writes that happened-before that volatile write in the publisher (including ordinary field writes before the volatile store). That is the safe-publication pattern.

### Double-checked locking

```java
final class BrokenDcl {
    private static Config instance; // missing volatile

    static Config get() {
        if (instance == null) {                 // (A) unsynchronized read
            synchronized (BrokenDcl.class) {
                if (instance == null) {
                    instance = new Config();    // (B) publish reference
                }
            }
        }
        return instance;
    }
}
```

Without `volatile` on `instance`, another thread can pass (A), see a non-null reference from (B), and still observe default field values inside `Config` because constructor writes are not forced visible. Fixes:

1. `private static volatile Config instance;`
2. Prefer the holder idiom (class initialization is thread-safe):

```java
final class Config {
    private static final class Holder {
        static final Config INSTANCE = new Config();
    }
    static Config get() { return Holder.INSTANCE; }
}
```

### Backend scenarios

- Feature flag / maintenance mode flipped via actuator.
- Reloaded `SecurityFilter` config pointer published to request threads.
- "Warmup done" boolean (prefer publishing an immutable snapshot object instead of a bare boolean plus open mutable structures).

### Misconceptions

- "volatile is a lighter synchronized for everything." Wrong scope: no exclusion, no atomic RMW.
- "One volatile field makes the whole class safe." Other mutable fields still need a protocol.

### Trade-offs

| Approach | When it fits | Cost |
| --- | --- | --- |
| volatile flag / published ref | Single writer or simple publication | Easy to misuse for counters |
| AtomicBoolean / AtomicReference | Need CAS on the flag/ref | Slightly more API surface |
| synchronized / lock | Multi-field invariants | Contention under hot locks |

### Check

6. Why does `volatile int count; count++` still lose updates under two threads?
7. A colleague says "volatile is like a memory barrier, so my whole critical section is ordered." What would you correct?

---

## 5/12 · synchronized / intrinsic locks (deep)

### The problem

You have an invariant: `withdraw` must not let balance go negative, and `deposit` plus `withdraw` must not interleave mid-update. Visibility alone is not enough. You need **mutual exclusion** and a happens-before edge between writers and readers of the same state.

### Internals

Every Java object has a **monitor**.

1. `synchronized (obj) { ... }` (or a synchronized method) **locks** that monitor on entry and **unlocks** on exit (including exceptional exit).
2. Only one thread holds a given monitor at a time.
3. Unlock happens-before every subsequent lock of the same monitor. Combined with program order, writes inside the critical section become visible to the next thread that enters.

### Code: protected counter, line by line

```java
final class SafeCounter {
    private int count;                      // (1) guarded by lock
    private final Object lock = new Object(); // (2) private final lock

    void increment() {
        synchronized (lock) {               // (3) acquire
            count++;                        // (4) RMW under exclusion
        }                                   // (5) release
    }

    int get() {
        synchronized (lock) {               // (6) same monitor
            return count;                   // (7)
        }
    }
}
```

- (1) Document the guard. If you read `count` outside the lock, you reintroduce races.
- (2) Prefer a private lock so callers cannot participate in your protocol by synchronizing on `this`.
- (3)–(5) Exclusion makes the RMW atomic *with respect to other threads using the same lock*. Unlock publishes the write.
- (6)–(7) Readers use the same monitor so they participate in the same hb edge.

### wait / notify (know it, prefer higher-level tools)

```java
synchronized (lock) {
    while (!condition) {   // always while, not if
        lock.wait();       // releases monitor, waits, reacquires before return
    }
    // condition holds under the lock
}
```

Spurious wakeups and multiple predicates make `if (!condition) wait()` fragile. For new backend code, prefer `BlockingQueue`, `CountDownLatch`, `Semaphore`, or `Condition` with `ReentrantLock` unless you have a reason to drop to wait/notify.

### Backend scenario

An in-memory rate limiter: `tokens` and `lastRefillNanos` must update together. One synchronized block (or one ReentrantLock) around refill+consume preserves the invariant. Making both fields volatile does not.

### Misconceptions

- "I synchronized the write method; reads can be lock-free." Often wrong: readers need the same hb edge (same lock, or another documented protocol).
- "Synchronized methods on different objects protect shared static state." They do not, unless they lock the same monitor.
- "Long I/O inside synchronized is fine." It holds the lock; other threads block. On virtual threads with JDK 21–23 it can also pin a carrier (see §11).

### Trade-offs

| Choice | Upside | Cost |
| --- | --- | --- |
| synchronized | Simple, less error-prone unlock | No timed tryLock; pinning concerns on VT before JDK 24 |
| Smaller critical sections | Less contention | Must not split an invariant across sections |
| One lock for whole service | Easy correctness | Throughput cliff under load |

### Check

8. Why must `get()` use the same lock as `increment()` in `SafeCounter`?
9. Two methods synchronize on `this` and a third synchronizes on `lock`. They all touch `count`. What goes wrong?

---

## 6/12 · ReentrantLock

### The problem

You need "try to acquire for 50 ms, then shed load," or lock acquisition that responds to interruption, or multiple condition queues. Intrinsic locks cannot do timed try-lock.

### Code

```java
final class Account {
    private final ReentrantLock lock = new ReentrantLock(); // (1)
    private int balance;

    boolean tryWithdraw(int amount, long ms) throws InterruptedException {
        if (!lock.tryLock(ms, TimeUnit.MILLISECONDS)) { // (2)
            return false; // (3) caller can fail fast / shed
        }
        try {
            if (balance < amount) return false;
            balance -= amount; // (4)
            return true;
        } finally {
            lock.unlock(); // (5) always
        }
    }
}
```

- (1) Explicit lock object. Optional fairness: `new ReentrantLock(true)` (usually slower under contention).
- (2)–(3) Timed acquire: backpressure without blocking forever.
- (4) Same exclusion + visibility story as synchronized: unlock happens-before a later successful lock.
- (5) Forgetting unlock is an outage. Use try/finally always.

### When to prefer which

| Need | Prefer |
| --- | --- |
| Simple critical section | synchronized |
| tryLock / timed / interruptible | ReentrantLock |
| Multiple Conditions | ReentrantLock |
| Virtual threads + long blocking under a lock on JDK 21–23 | Prefer ReentrantLock or shrink synchronized; see JDK 24 / JEP 491 |

**Java 17:** ReentrantLock is unchanged in spirit; same API.

### Check

10. Why is `lock()` without try/finally a production hazard even if your method "cannot throw"?

---

## 7/12 · Atomics and CAS (deep)

### The problem

A metrics interceptor increments a shared counter on every request. A lock works but becomes a hotspot at high RPS. You want atomic updates on one variable without holding a monitor.

### CAS internals, step by step

**Compare-and-set** (CAS) is a CPU primitive exposed by `AtomicInteger` and friends:

1. Read the current value (`expected`).
2. Compute `next`.
3. Atomically: if the cell still equals `expected`, replace it with `next` and return success; else fail.
4. On failure, retry (typical loop).

```java
final class AtomicCounter {
    private final AtomicInteger count = new AtomicInteger(); // (1)

    void increment() {
        count.incrementAndGet(); // (2) CAS loop inside JDK
    }

    int get() { return count.get(); } // (3) volatile-like read semantics
}
```

Hand-rolled shape of what many atomic methods do:

```java
int prev;
do {
    prev = count.get();                         // (a)
} while (!count.compareAndSet(prev, prev + 1)); // (b) fail → retry
```

Timeline under contention:

```text
A: get→5          CAS(5→6) OK
B:     get→5  CAS(5→6) FAIL  get→6  CAS(6→7) OK
```

### AtomicLong vs LongAdder

- **AtomicLong:** one memory location; great when you need the exact value often or custom CAS.
- **LongAdder:** spreads updates across cells, sums on read. Better for hot write-mostly counters (metrics) under contention (see LongAdder Javadoc purpose).

### What atomics do not do

Two `AtomicInteger` fields updated "together" are not one atomic business operation. If the invariant spans both, use one lock (or a single atomic structure that encodes the state).

### Backend scenarios

- Request/error counters on a filter.
- Idempotency "attempt count" on a local guard (cluster-wide idempotency still needs Redis/DB).
- Lock-free status enum via `AtomicReference`.

### Misconceptions

- "Atomic means my whole service is thread-safe." Only that variable's atomic operations.
- "CAS always beats locks." Under heavy contention with large retry rates, locks or adders can win; measure.

### Trade-offs

| Tool | Best for | Watch out |
| --- | --- | --- |
| AtomicInteger/Long | Simple RMW, exact value | Hot contention on one cell |
| LongAdder | Write-mostly metrics | `sum()` is not a perfect instantaneous snapshot |
| synchronized | Multi-field invariants | Contention |

### Check

11. Sketch why `atomicA.incrementAndGet(); atomicB.incrementAndGet();` can leave A and B disagreeing if another thread reads both mid-update.
12. When would you refuse LongAdder for a balance field?

---

## 8/12 · Deadlocks, starvation, livelock

### The problem

Checkout locks `orderLock` then `inventoryLock`. Inventory reconciliation locks `inventoryLock` then `orderLock`. Under load, both grab the first lock and wait forever for the second. Requests hang. CPU looks idle.

```text
Thread-1: holds A, waits for B
Thread-2: holds B, waits for A
```

### Fixes that work

1. **Global lock order** (always A then B).
2. **tryLock** with timeout and backoff; release and retry.
3. Fewer locks; single serializing queue for that aggregate.
4. Never call alien code while holding locks (callbacks can grab other locks).

### Production detection

`jcmd <pid> Thread.print` (or `jstack`) often prints `Found one Java-level deadlock`. `ThreadMXBean.findDeadlockedThreads()` for monitoring.

### Starvation / livelock

Starvation: a thread never gets the lock or CPU (unfair locks under load, pinned carriers). Livelock: threads keep responding but make no progress (retry without jitter). Rarer than deadlock in typical Spring services; still real.

### Check

13. You control lock order in your code, but a library callback inside your lock takes its own lock. What risk did you reintroduce?

---

## 9/12 · Executors and thread pools (deep)

### The problem

A spike of report-generation requests creates a thread per request. The JVM hits "unable to create native thread" or the machine swaps to death. Or you used `Executors.newFixedThreadPool(8)` and the heap dies instead: the queue grew without bound.

### Internals

An `ExecutorService` owns worker threads and a queue.

1. `submit` / `execute` places work.
2. Workers pull tasks and run them.
3. Memory consistency (package docs): actions in the caller before submit happen-before the task's execution; task actions happen-before a successful `Future.get()`.

### The unbounded queue trap

```java
// Javadoc: fixed threads, shared UNBOUNDED queue
ExecutorService risky = Executors.newFixedThreadPool(8);
```

When consumers are slow, tasks pile in the queue until memory is gone. Latency explodes long before death.

### Bounded pool with backpressure, line by line

```java
ExecutorService reports = new ThreadPoolExecutor(
        8,                              // (1) core size
        8,                              // (2) max size (= core here)
        0L, TimeUnit.MILLISECONDS,      // (3) keep-alive (unused if core==max)
        new ArrayBlockingQueue<>(500),  // (4) bounded queue
        new ThreadPoolExecutor.CallerRunsPolicy()); // (5)
```

- (1)–(2) Cap concurrency for this workload.
- (4) Hard limit on queued work.
- (5) When full, the **caller** runs the task. Producers slow down naturally instead of OOM.

Always shut down pools (`shutdown` / `shutdownNow`, or try-with-resources where `AutoCloseable` applies, Java 19+).

### Sizing guidance (heuristic, then measure)

- CPU-bound on platform threads: about one thread per core.
- I/O-bound on platform threads: more threads can help until overhead wins; classic starting formula cores × (1 + wait/compute), then measure.
- I/O-bound on virtual threads (Java 21): usually one virtual thread per task, plus a `Semaphore` or pool limiting the scarce resource (DB connections, downstream RPS).

**Java 17:** same ThreadPoolExecutor story; no virtual-thread executor.

### Backend scenario

Email / PDF workers behind an API. Bound the queue. Return 429 or use CallerRunsPolicy. Watch queue depth as a metric.

### Misconceptions

- "`newCachedThreadPool` is fine for servers." It can create unbounded threads.
- "Submit and forget is fine." See CompletableFuture section: exceptional completion is captured; if you never observe it and never attach handlers, *your* code ignores a failure that already happened.

### Check

14. Why can CallerRunsPolicy protect the heap but increase API latency for the calling request thread?
15. What happens-before edge lets you hand a non-volatile POJO to a worker safely via `submit`?

---

## 10/12 · CompletableFuture (deep) · exception model corrected

### The problem

You fan out three downstream HTTP calls, combine results, and apply a timeout. Sometimes a call fails and nobody notices until a dependent stage misbehaves. Or you block the common pool with JDBC and unrelated parallel streams stall.

### Default executor (verified)

Async methods **without** an `Executor` argument run on `ForkJoinPool.commonPool()` (unless parallelism is less than 2, in which case a new thread is created per task). That shared pool is a bad home for blocking I/O in a server. Pass your own executor (or a virtual-thread-per-task executor on Java 21).

### Exceptional completion (precise; this was wrong in draft v1)

When the supplier / function throws:

1. The `CompletableFuture` **completes exceptionally**. The exception is stored in the future's result state. It does **not** evaporate.
2. `get()` throws `ExecutionException` whose cause is the original exception (for the usual CompletionException wrapping rules described in the Javadoc).
3. `join()` throws unchecked `CompletionException` with the underlying cause.
4. `isCompletedExceptionally()` returns true.
5. Dependent stages:
   - `thenApply` / `thenAccept` / … **skip** their function and complete exceptionally with the same failure (propagation).
   - `handle` / `whenComplete` / `exceptionally` run and can recover or observe.

So the common bug is **not** "the exception disappeared." The bug is **you never observed the exceptional completion**: no `get`/`join`, no `whenComplete`/`handle`/`exceptionally`, no logging callback. The failure is sitting in the future (and may propagate through a chain you also ignore).

Contrast with `ExecutorService.submit(Callable)`: same idea for `Future`: the exception is captured; ignoring the `Future` means *you* ignore a stored failure.

```java
CompletableFuture<String> cf = CompletableFuture
        .supplyAsync(() -> httpGet(url), ioExecutor) // (1) your executor
        .thenApply(this::parse)                      // (2) skipped if (1) failed
        .orTimeout(2, TimeUnit.SECONDS)              // (3)
        .whenComplete((ok, err) -> {                 // (4) always observe
            if (err != null) log.warn("fetch failed", err);
        })
        .exceptionally(ex -> fallback());            // (5) recover to a value
```

Line by line:

- (1) Blocking HTTP off the common pool.
- (2) Runs only on normal completion of the previous stage.
- (3) Completes exceptionally with timeout if still incomplete.
- (4) **Observation point.** Whether you recover or not, do not pretend failures are invisible.
- (5) Turns exceptional completion into a normal completion with `fallback()`.

### Fan-out pattern

```java
List<CompletableFuture<Price>> futures = suppliers.stream()
        .map(s -> CompletableFuture.supplyAsync(() -> s.fetch(sku), ioExecutor))
        .toList();

CompletableFuture<Void> all =
        CompletableFuture.allOf(futures.toArray(CompletableFuture[]::new));

all.join(); // surfaces a CompletionException if any stage failed
List<Price> prices = futures.stream()
        .map(CompletableFuture::join)
        .toList();
```

If you need partial success, do not `allOf().join()` blindly; `handle` per future and decide.

### Backend scenarios

- Parallel price quotes with a 200 ms budget.
- "Load user + entitlements + flags" then render.
- Never: `supplyAsync(this::jdbcCall)` with no executor in a latency-critical service.

### Misconceptions

- "If I don't call get, exceptions vanish." Wrong: they become exceptional completion. You failed to observe them.
- "thenApplyAsync is always required." Not always; know whether you want the completing thread to run the next function.
- "cancel interrupts my HTTP call." Cancellation completes the future exceptionally with `CancellationException`; interrupting the underlying work is not automatic unless you built that.

### Trade-offs

| Style | Upside | Cost |
| --- | --- | --- |
| CompletableFuture chains | Composition, timeouts | Easy to forget observation / wrong executor |
| Virtual thread + blocking code | Readable control flow | Need structured concurrency discipline (see JDK structured APIs as they stabilize) |
| Reactive (WebClient flux, etc.) | Backpressure tooling | Different mental model; do not mix carelessly |

### Check

16. A `supplyAsync` throws. You never call `get`/`join`, but you did `cf.whenComplete((v,e) -> log(e))`. Was the exception "lost"? What state is `cf` in?
17. Why can `thenApply` after a failed stage never run your mapper, yet `cf.join()` still throw?

---

## 11/12 · Virtual threads (Java 21 first)

### The problem

You want thread-per-request simplicity with thousands of concurrent blocking DB/HTTP calls. A 400-thread platform pool is awkward: too small and queues grow; too large and memory dies. Virtual threads exist for that shape of workload.

### Version map

| Version | What you get |
| --- | --- |
| **Java 21 (default for this chapter)** | Virtual threads final (JEP 444) |
| Java 17 | No virtual threads; use platform pools |
| JDK 24 | JEP 491: synchronized / monitor wait largely stop pinning virtual threads (default locking mode). Spring Boot docs recommend 24+ for best VT experience |

### Internals, step by step

1. A virtual thread is still a `java.lang.Thread`.
2. To run Java code it is **mounted** on a carrier platform thread.
3. When it blocks on supported JDK I/O, the runtime can **unmount** it, freeing the carrier for another virtual thread, then remount later when I/O completes.
4. You write blocking code; the runtime scales like async underneath for those blocking points.

```mermaid
flowchart LR
  VT1["VT-1 blocking on JDBC"]
  VT2["VT-2 runnable"]
  C["Carrier platform thread"]
  VT1 -->|unmount| C
  C -->|mount| VT2
```

### Code

```java
try (var exec = Executors.newVirtualThreadPerTaskExecutor()) { // (1)
    List<Future<Price>> futures = suppliers.stream()
            .map(s -> exec.submit(() -> s.fetchPrice(sku)))  // (2) blocking OK
            .toList();
    for (Future<Price> f : futures) {
        prices.add(f.get()); // (3) observe results / exceptions
    }
} // (4) close waits for tasks
```

Or `Thread.startVirtualThread(() -> handle(request));`.

### Rules of thumb (JEP 444)

- Do **not** pool virtual threads. Create one per task.
- Limit scarce resources with `Semaphore`, DB pool size, rate limits.
- Keep `ThreadLocal` use light (supported; heavy use across huge task counts wastes memory).
- Virtual threads are daemon threads. In Spring Boot, see `spring.main.keep-alive` if daemon-only work would let the JVM exit.

### Pinning (JDK 21–23)

If a virtual thread blocks inside `synchronized` (or certain native frames), it may stay **pinned** to its carrier: that carrier cannot run other virtual threads. Frequent long pinning destroys scalability. Detect with JFR `jdk.VirtualThreadPinned`. Mitigate by narrowing synchronized regions, avoiding blocking I/O while holding monitors, or using `ReentrantLock`. **JDK 24 / JEP 491** removes most synchronized pinning.

### Spring Boot

`spring.threads.virtual.enabled=true` (Boot 3.2+, Java 21+). Requests can run on virtual threads. Your JDBC pool remains a hard limit. Spring docs note that some dedicated pool properties stop applying the same way because scheduling moves to JVM-wide carriers, and they strongly recommend Java 24+ for pinning reasons.

### Backend scenario

Fan-out to 50 suppliers per product page with blocking HTTP clients. One virtual thread per supplier call + a semaphore of 20 if the supplier rate-limits you. Do not create a fixed pool of 20 virtual threads.

### Misconceptions

- "Virtual threads make CPU work faster." No. Throughput for blocking concurrency, not free parallel speedup.
- "I should replace my DB pool with unlimited virtual threads." You will stampede the database.
- "synchronized is always safe with VT on Java 21." Pinning can still hurt until JDK 24.

### Trade-offs

| Approach | Fit | Cost |
| --- | --- | --- |
| Platform pool + bounded queue | Java 17, controlled concurrency | Harder to write blocking fan-out |
| Virtual threads per task | Java 21+ blocking I/O scale | Need resource limits; watch pinning on 21–23 |
| Reactive stack | Existing reactive codebase | Steeper model; not required for VT |

### Check

18. Why is "pool of 100 virtual threads" usually the wrong design?
19. You block in `synchronized` reading a socket on Java 21. What happens to the carrier, and what changes on Java 24?

---

## 12/12 · Decision guide and production field kit

```text
Stop flag or published immutable config snapshot?
  → volatile or AtomicReference (Java 21 first; same on 17)

Single counter / RMW?
  → Atomic* or LongAdder (hot write-mostly)

Invariant over several fields?
  → synchronized or ReentrantLock (one protocol)

Many blocking I/O tasks on Java 21+?
  → virtual threads per task + limit scarce resources
  → Java 17: bounded ThreadPoolExecutor instead

Server work queue on platform threads?
  → ThreadPoolExecutor(bounded queue, explicit rejection)

Async composition?
  → CompletableFuture with explicit executor + observe exceptional completion
```

### Field kit

- Thread dump: `jcmd <pid> Thread.print`
- Deadlocks: dump section or `ThreadMXBean`
- Virtual thread pinning: JFR `jdk.VirtualThreadPinned` (especially JDK 21–23)
- Pool health: active threads, queue depth, rejection count
- CF failures: `whenComplete` / metrics on exceptional completion, not vibes

### Lab teaser (not built this turn)

Concurrency Race Simulator will step lost updates, visibility, CAS, and synchronized handoff as an **educational simulation**, labeled not-a-JVM. Design sketch: `internal/concurrency-race-lab-design.md`.

---

## Answers

1. No. Java passes the reference by value. Reassigning the local parameter does not change the caller's variable. Mutating the object through the reference would be visible.
2. No. Virtual threads help concurrent blocking scale. CPU-bound work still needs cores; a single-core 200 ms transform stays ~200 ms.
3. Visibility first (flag publication). Second: confirm a happens-before edge (volatile/lock/etc.) and that the worker is actually evaluating the flag (not blocked inside `doWork`).
4. Concurrent collection handoff documents that actions before the put happen-before actions after a successful get/take in another thread. The map publication supplies the edge.
5. Unlock in the writer only creates an hb edge to threads that *later lock the same monitor*. Readers that never lock do not gain that edge.
6. `count++` is still read/modify/write. Volatile does not make that compound action atomic.
7. Volatile orders around that field's volatile accesses per the JLS; it is not a free critical section for arbitrary code and shared state.
8. Otherwise the read does not necessarily participate in unlock→lock happens-before with the writer; you can see stale values.
9. They are different monitors. Exclusion and hb edges do not span them. Updates race.
10. `Error`s, sneaky runtime exceptions from helpers, or future edits can skip unlock and jam the lock forever.
11. Another thread can observe new A and old B between the two increments. No single atomic action spans both.
12. When you need a precise authoritative balance for business decisions, not a eventually-summed metric.
13. Lock-order inversion with a lock you do not control. Avoid alien callbacks under locks.
14. The request thread does the rejected work itself, so that HTTP call pays the cost; heap stays bounded.
15. Submit happens-before task start: writes before submit are visible to the task without extra volatiles for that handoff.
16. Not lost. `cf` is completed exceptionally (or recovered if you chained exceptionally after). `whenComplete` observed it.
17. `thenApply` is skipped on exceptional completion and the failure propagates; `join()` throws `CompletionException` because the stage completed exceptionally.
18. Virtual threads are cheap; pooling reintroduces the scarcity you removed. Limit the scarce resource instead.
19. On 21–23 the virtual thread can pin the carrier while blocked in synchronized I/O. On 24, JEP 491 largely removes synchronized pinning so the VT can unmount.

---

## References (verified)

- JLS SE 21 §17: https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html  
- JLS SE 17 §17: https://docs.oracle.com/javase/specs/jls/se17/html/jls-17.html  
- java.util.concurrent memory consistency: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html  
- CompletableFuture: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html  
- Executors / ThreadPoolExecutor: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html  
- ReentrantLock: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html  
- LongAdder: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html  
- JEP 444: https://openjdk.org/jeps/444  
- JEP 491: https://openjdk.org/jeps/491  
- Virtual threads guide: https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html  
- Spring Boot virtual threads: https://docs.spring.io/spring-boot/reference/features/spring-application.html#features.spring-application.virtual-threads  

### Videos (oEmbed verified 2026-12-13)

- Brian Goetz, From Concurrent to Parallel: https://www.youtube.com/watch?v=QicNusGdz4g  
- Modern, Scalable Concurrency (Java channel): https://www.youtube.com/watch?v=fq0OEX0XYR8  
- Thinking In Parallel (Marks & Goetz): https://www.youtube.com/watch?v=2nup6Oizpcw  
- Age of Virtual Threads (Pressler & Bateman): https://www.youtube.com/watch?v=YQ6EpIk7KgY  
- Project Loom (Pressler): https://www.youtube.com/watch?v=EO9oMiL1fFo  
- Continuations Under the Covers (Pressler, JVMLS): https://www.youtube.com/watch?v=6nRS6UiN7X0  

---

## Status after approval

Narrative approved. Learning Center topic `java.concurrency-jmm` replaced in place and seeded (content_version 8). Next phase when you want it: Concurrency Race Simulator lab (design sketch already in `internal/concurrency-race-lab-design.md`).

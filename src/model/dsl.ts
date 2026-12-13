import type { Access, Action, Operand, Program } from "./types.ts";

export interface ThreadDsl {
  inc(target: string, access?: Access): void;
  publish(target: string, value: Operand): void;
  publishVolatile(target: string, value: Operand): void;
  read(target: string, into: string, access?: Access): void;
  write(target: string, value: Operand, access?: Access): void;
  sync(monitor: string, body: () => void): void;
  spawn(child: string, body: (t: ThreadDsl) => void): void;
  join(child: string): void;
  print(label: string, reg: string): void;
  cas(target: string, expected: number, update: number, into: string): void;
  fetchAdd(target: string, delta: number, into: string): void;
}

class ThreadBuilder implements ThreadDsl {
  private seq = 0;
  private regs = 0;

  constructor(
    readonly thread: string,
    private readonly actions: Action[],
    private readonly threads: string[],
  ) {}

  private nextId(): string {
    const id = `${this.thread}.${this.seq}`;
    this.seq += 1;
    return id;
  }

  private autoReg(): string {
    const name = `${this.thread}.r${this.regs}`;
    this.regs += 1;
    return name;
  }

  inc(target: string, access: Access = "plain"): void {
    const into = this.autoReg();
    this.read(target, into, access);
    this.write(target, { reg: into, add: 1 }, access);
  }

  publish(target: string, value: Operand): void {
    this.write(target, value, "plain");
  }

  publishVolatile(target: string, value: Operand): void {
    this.write(target, value, "volatile");
  }

  read(target: string, into: string, access: Access = "plain"): void {
    this.actions.push({
      kind: "read",
      id: this.nextId(),
      thread: this.thread,
      target,
      access,
      into,
    });
  }

  write(target: string, value: Operand, access: Access = "plain"): void {
    this.actions.push({
      kind: "write",
      id: this.nextId(),
      thread: this.thread,
      target,
      access,
      value,
    });
  }

  sync(monitor: string, body: () => void): void {
    this.actions.push({
      kind: "lock",
      id: this.nextId(),
      thread: this.thread,
      monitor,
    });
    body();
    this.actions.push({
      kind: "unlock",
      id: this.nextId(),
      thread: this.thread,
      monitor,
    });
  }

  spawn(child: string, body: (t: ThreadDsl) => void): void {
    if (!this.threads.includes(child)) this.threads.push(child);
    this.actions.push({
      kind: "start",
      id: this.nextId(),
      thread: this.thread,
      child,
    });
    body(new ThreadBuilder(child, this.actions, this.threads));
  }

  join(child: string): void {
    this.actions.push({
      kind: "join",
      id: this.nextId(),
      thread: this.thread,
      child,
    });
  }

  print(label: string, reg: string): void {
    this.actions.push({
      kind: "print",
      id: this.nextId(),
      thread: this.thread,
      label,
      reg,
    });
  }

  cas(target: string, expected: number, update: number, into: string): void {
    this.actions.push({
      kind: "cas",
      variant: "compareAndSet",
      id: this.nextId(),
      thread: this.thread,
      target,
      expected,
      update,
      into,
    });
  }

  fetchAdd(target: string, delta: number, into: string): void {
    this.actions.push({
      kind: "cas",
      variant: "fetchAdd",
      id: this.nextId(),
      thread: this.thread,
      target,
      delta,
      into,
    });
  }
}

export function buildProgram(
  meta: { id: string; title: string; init: Record<string, number> },
  main: (t: ThreadDsl) => void,
): Program {
  const threads = ["main"];
  const actions: Action[] = [];
  main(new ThreadBuilder("main", actions, threads));
  return {
    id: meta.id,
    title: meta.title,
    init: { ...meta.init },
    threads,
    actions,
  };
}

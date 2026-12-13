## Understand

A worker spins while a flag is false. Main sets the flag later. In the model, worker reads may still see the initial value.

The model can allow a stale read. It cannot promise the loop ends.

The panel titled "What the compiler may do" is a JIT story. It is not model output.

Step a plain-flag run where the worker reads one, then zero. Skip intro if you want to guess first.

## Visualize

A plain read of the flag may see zero even after the write appears in the program.

Make the flag volatile. The stale pair leaves the outcome set. That is monotonic visibility, not a promise that the loop stops.

## Experiment

Step the worker reads. Ask whether the worker can read one and then zero. With a plain flag, yes. With volatile, no.

## Apply

Make the flag visible. Mark it volatile, or use one lock on the write and both reads.

The accept set is never the stale pair. Volatile is the tight fix.

## Verify

Say whether sleep in the loop makes a plain flag correct. It does not. Then break the volatile program so a reversed read pair returns.
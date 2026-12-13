## Understand

A worker spins while a flag is false. The main thread later sets the flag. In the model those worker reads may still see the initial value.

The model can say a read may be stale. It cannot say the loop never terminates.

The panel titled "What the compiler may do" is a JIT story. It is not model output.

The bench plays a plain-flag run the model allows: r1=1 then r2=0. Skip intro if you want to guess before the stage moves.

## Visualize

A plain read of the flag may see the initial 0 even after the write exists in the program.

Make the flag volatile. The stale pair `r1=1,r2=0` leaves the outcome set. That is monotonic visibility, not a promise that the loop ends.

## Experiment

Step the worker reads. Ask: can the worker read 1 and then 0? With a plain flag, yes. With volatile, no.

## Apply

Make the flag visible. You may mark it volatile, or lock the write and both reads.

The accept set is: never `r1=1,r2=0`. Volatile is the tight fix.

## Verify

Predict whether a `Thread.sleep` in the loop makes a plain flag correct. Then take the volatile program and make the smallest change that allows a reversed pair of reads.

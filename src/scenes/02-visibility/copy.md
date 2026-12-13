## Understand

A worker loops while `flag` is false. Main sets `flag` to true later. You would expect the loop to stop.

A plain read is allowed to keep seeing the old false. The model is not promising that the loop ends.

The panel about the compiler is a separate story. It is not what the memory model just computed.

## Visualize

A plain flag can be read as false after main has written true. That stale pair is the bug.

Mark the flag volatile, or protect the write and the reads with the same lock. The stale pair leaves the allowed outcomes. The model still does not promise the loop stops in real time. It only drops that reversed pair.

## Experiment

Step the worker's reads. With a plain flag, the worker can see true and then false. With volatile, that pair is gone.

## Apply

Make the flag visible to the worker. Volatile is the small fix. One lock on the write and both reads also works.

A passing fix never allows the stale pair.

## Verify

Sleeping inside the loop does not make a plain flag correct. Then break a volatile flag so the reversed reads come back.

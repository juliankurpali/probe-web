## Understand

Two threads each add one to the same counter. After both finish, you would expect two.

`count++` is not one step. It reads the current number, adds one in the thread, then writes that number back. The other thread can read the old number before the first write lands.

Join only waits until both threads are done. It does not stop them from reading the same value.

## Visualize

Watch one shared number. Pick a version of the program and see which finals the model still allows.

Plain `count++` can finish at 1 or 2. Volatile does not glue the read to the write, so 1 can remain. A lock around the whole increment, or an atomic increment, leaves only 2.

## Experiment

Step the two threads yourself. Find a schedule that prints 1, then one that prints 2.

When a button says the other thread is next, that is the model refusing to skip ahead in this particular run.

## Apply

Stop the lost update. The read and the write have to become one step, or the other thread has to wait outside a lock.

Volatile is here so you can see it fail. A passing fix never allows a final count of 1, and still allows 2.

## Verify

Three threads, same bug. Then take a correct atomic counter and put the bug back with the smallest change.

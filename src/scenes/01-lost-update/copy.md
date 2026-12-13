## Understand

Two threads each add one to the same counter. Main joins both threads, then prints the total.

Each `count++` is a read and a write. Nothing orders one thread's pair with the other thread's pair.

Guess the totals first. Then step the run where the total is one.

Virtual threads change how many threads you can start. They do not change these memory rules.

## Visualize

Each increment is a read of count, then a write of that value plus one. Program-order arrows stay inside one thread.

There is no arrow from one thread's write to the other thread's read. Turn on a synchronized block to add an unlock-to-lock edge. The lost total should disappear.

## Experiment

Step Thread A and Thread B. Find the run where the final value is one. Then find a run where it is two.

A thread waiting on a lock cannot move until the lock is free. Reset returns to step zero at once.

## Apply

Start from the broken counter. You may wrap the increment in synchronized, or make the field atomic. Volatile is available so you can see that it fails.

Check my fix runs the model. The accept set is never count equals one. Always count equals two.

## Verify

Predict the finals for three plain count increments. Then take the AtomicInteger version and make the smallest change that brings count equals one back.
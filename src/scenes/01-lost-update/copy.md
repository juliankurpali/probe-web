## Understand

Two threads each add one to the same counter, then the main thread joins them and prints the total.

`count++` is two actions: a read and a write. Nothing yet orders one thread's pair with the other's.

Guess the totals first. Then step the failing run. Virtual threads (Java 21) change how many threads you can start. They do not change these memory rules.

The bench plays a run the model allows where the total is 1. Skip intro if you want to guess before the stage moves.

## Visualize

Each increment is a read of `count` and a write of that value plus one. Program-order arrows stay inside a thread.

There is no arrow from one thread's write to the other thread's read. Turn on a synchronized block to add an unlock-lock edge. The lost total should disappear.

## Experiment

Step Thread A and Thread B. Find the run where the final value is 1. Then find a run where it is 2.

A thread waiting on a lock cannot move until the lock is free. Reset returns to step 0 at once.

## Apply

Start from the broken counter. You may wrap the increment in synchronized, or make the field atomic. Volatile is available so you can see that it fails.

Check my fix runs the model. The accept set is: never `count=1`, always `count=2`.

## Verify

Predict the finals for three plain `count++` threads. Then take the AtomicInteger version and make the smallest change that brings `count=1` back.

## Understand

A child thread writes 42. Main reads that field, and only then joins the child.

Join is what orders the child's writes before your read. A read that happens first can still see 0.

## Visualize

Start and join are edges you can see. A read that sits above join has no edge from the child's write, so 0 stays allowed.

Move the read to after join. The print of 0 leaves the model. 42 remains.

## Experiment

Step until main reads. Find a run that prints 0, then one that prints 42. The child can still be running when main reads early.

## Apply

Join the child before main reads. That is the whole fix.

A passing program never prints 0. It prints 42.

## Verify

Sleeping on main does not force 42. Then break the fixed program so 0 comes back.

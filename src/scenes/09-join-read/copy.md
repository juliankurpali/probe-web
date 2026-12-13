## Understand

A child thread writes forty-two into value. On main, you read value before you join that child.

The model may still show zero. Join has not ordered the child's write ahead of your read yet.

Say what main can print. Then step a run where the print is zero. Skip intro if you want to guess first.

## Visualize

Start and join draw solid edges on the stage. A read that sits before join has no edge from the child's write.

Move the read below join in the program order on main. The zero print should leave the outcome set.

## Experiment

Step until main reads. Ask whether the child could still be running. Find a run with r1 equals zero, then one with forty-two.

## Apply

Turn on the fix that means join before read. The checker maps it to the reordered program.

The accept set is never r1 equals zero. Always r1 equals forty-two.

## Verify

Say whether sleeping on main would force forty-two. It would not. Then break the fixed program so zero returns.
export const lostUpdateStory = {
  title: "The tutorial counter",
  summary:
    "The Java Tutorials use a Counter whose increment is c++. Two threads can interfere, so the documented fixes are a synchronized method or AtomicInteger.",
  takeaway:
    "A lost update is two separate steps, not a missing cache flush. AtomicInteger is one step. synchronized is also enough.",
  sources: [
    {
      label: "Oracle Java Tutorials: Atomic Variables",
      url: "https://docs.oracle.com/javase/tutorial/essential/concurrency/atomicvars.html",
      read: true,
    },
  ],
};

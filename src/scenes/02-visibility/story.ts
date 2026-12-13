export const visibilityStory = {
  title: "A loop the compiler may freeze",
  summary:
    "Shipilev's JMM Pragmatics notes that a racy spin loop can be reduced to while(true): the read is hoisted, and the worker never sees the write. That is a compiler story. This scene's model only shows stale reads.",
  takeaway:
    "Visibility is a happens-before question. Sleep and luck are not a fix. Volatile makes successive reads monotonic. It does not prove the loop ends.",
  sources: [
    {
      label: "Aleksey Shipilev, Java Memory Model Pragmatics (2014)",
      url: "https://shipilev.net/blog/2014/jmm-pragmatics/",
      read: true,
    },
  ],
};

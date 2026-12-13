import type { TopicId } from "./index.ts";

export interface TopicIntroPage {
  title: string;
  paragraphs: string[];
}

export const TOPIC_INTRO: Record<TopicId, TopicIntroPage[]> = {
  jmm: [
    {
      title: "Java memory model",
      paragraphs: [
        "This track is about what two threads may see when they share fields.",
        "Probe runs a small model of the Java Memory Model. It is not the JVM.",
        "You predict an outcome, watch the model allow or forbid it, then try a fix.",
      ],
    },
    {
      title: "Five pages per scene",
      paragraphs: [
        "Understand asks what you expect before you run anything.",
        "Visualize puts the stage first. You turn rules on and off and watch outcomes change.",
        "Experiment steps the failure. Apply is your fix. Verify checks you can break it again.",
      ],
    },
  ],
  threads: [
    {
      title: "Thread lifecycle",
      paragraphs: [
        "This track is about start, join, and what main may see while a child still runs.",
        "Join adds a happens-before edge. A read before join does not.",
        "Each scene uses the same five pages as the memory model track.",
      ],
    },
  ],
  io: [],
};
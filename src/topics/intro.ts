import type { TopicId } from "./index.ts";

export interface TopicIntroPage {
  title: string;
  paragraphs: string[];
}

export const TOPIC_INTRO: Record<TopicId, TopicIntroPage[]> = {
  jmm: [
    {
      title: "Two threads, one field",
      paragraphs: [
        "You will watch a shared counter and a shared flag. The surprise is not the syntax. It is which endings the language still allows.",
        "Each lesson asks you to guess first, then shows one run, then asks you to remove the bad ending.",
        "This is a small model of the Java memory model. It is not a running JVM, and it will say so.",
      ],
    },
  ],
  threads: [
    {
      title: "Join is an ordering, not a sleep",
      paragraphs: [
        "A child thread writes a value. If main reads before it joins, the model can still show the old value.",
        "You will see the missing edge, then move the read to after join.",
      ],
    },
  ],
  io: [],
};
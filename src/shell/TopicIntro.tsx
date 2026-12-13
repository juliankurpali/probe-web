import { useSession } from "../progress/store.ts";
import { TOPIC_INTRO } from "../topics/intro.ts";
import { topicById } from "../topics/index.ts";
import styles from "./TopicIntro.module.css";

export function TopicIntro() {
  const go = useSession((s) => s.go);
  const topicId = useSession((s) => s.topicId);
  const page = useSession((s) => s.topicPage);
  const topic = topicById(topicId);
  const pages = TOPIC_INTRO[topicId];
  const current = pages[page];

  if (!current) {
    go({ screen: "topic-scenes", topicId });
    return null;
  }

  const last = page >= pages.length - 1;

  return (
    <section className={styles.wrap} data-track={topicId}>
      <p className={styles.eyebrow}>{topic.title}</p>
      <h1>{current.title}</h1>
      {current.paragraphs.map((p) => (
        <p key={p.slice(0, 24)}>{p}</p>
      ))}
      <p className={styles.steps} aria-live="polite">
        Page {page + 1} of {pages.length}
      </p>
      <div className={styles.nav}>
        {page === 0 ? (
          <button type="button" onClick={() => go({ screen: "map" })}>
            Back to topics
          </button>
        ) : (
          <button type="button" onClick={() => go({ screen: "topic", topicId, page: page - 1 })}>
            Previous
          </button>
        )}
        <button
          type="button"
          className={styles.next}
          onClick={() =>
            last
              ? go({ screen: "topic-scenes", topicId })
              : go({ screen: "topic", topicId, page: page + 1 })
          }
        >
          {last ? "See scenes" : "Next"}
        </button>
      </div>
    </section>
  );
}
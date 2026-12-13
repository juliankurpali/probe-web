import { useSession } from "../progress/store.ts";
import { activeTopics } from "../topics/index.ts";
import styles from "./TopicPicker.module.css";

export function TopicPicker() {
  const go = useSession((s) => s.go);

  return (
    <section className={styles.wrap}>
      <h1>Topics</h1>
      <p className={styles.lead}>Open a topic. You get a short setup, then the lessons that are actually built.</p>
      <ul className={styles.list}>
        {activeTopics().map((topic) => (
          <li key={topic.id}>
            <button
              type="button"
              className={styles.card}
              data-track={topic.id}
              onClick={() => go({ screen: "topic", topicId: topic.id, page: 0 })}
            >
              <span className={styles.name}>{topic.title}</span>
              <span className={styles.blurb}>{topic.summary}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
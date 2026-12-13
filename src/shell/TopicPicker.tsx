import { useSession } from "../progress/store.ts";
import { activeTopics } from "../topics/index.ts";
import styles from "./TopicPicker.module.css";

export function TopicPicker() {
  const go = useSession((s) => s.go);

  return (
    <section className={styles.wrap}>
      <h1>Topics</h1>
      <p className={styles.lead}>Pick a track. Each track has a short intro, then its scenes.</p>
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
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
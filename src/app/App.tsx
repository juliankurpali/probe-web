import { useEffect } from "react";
import { HelpOverlay } from "../shell/HelpOverlay.tsx";
import { Intro } from "../shell/Intro.tsx";
import { SceneRunner } from "../shell/SceneRunner.tsx";
import { TopicIntro } from "../shell/TopicIntro.tsx";
import { TopicPicker } from "../shell/TopicPicker.tsx";
import { TopicScenes } from "../shell/TopicScenes.tsx";
import { Settings } from "../shell/Settings.tsx";
import { onProbeKey } from "../lib/keyboard.ts";
import { applyMotionAttr, systemPrefersReduced } from "../lib/reducedMotion.ts";
import { applyThemeAttr } from "../lib/theme.ts";
import { hasStoredProgress, loadProgress } from "../progress/persist.ts";
import { useSession } from "../progress/store.ts";
import { topicForScene } from "../topics/index.ts";
import { ProbeMark } from "../shell/ProbeMark.tsx";
import { parseHash, type Route } from "./routes.ts";
import styles from "./App.module.css";

function bootRoute(): Route {
  const parsed = parseHash(window.location.hash);
  if (parsed) return parsed;
  if (hasStoredProgress()) return { screen: "map" };
  return { screen: "intro" };
}

export function App() {
  const screen = useSession((s) => s.screen);
  const sceneId = useSession((s) => s.sceneId);
  const notice = useSession((s) => s.notice);
  const introOpen = useSession((s) => s.introOpen);
  const go = useSession((s) => s.go);
  const hydrate = useSession((s) => s.hydrate);
  const dismissNotice = useSession((s) => s.dismissNotice);
  const setHelp = useSession((s) => s.setHelp);
  const activeTopic = screen === "scene" ? topicForScene(sceneId) : null;

  useEffect(() => {
    const loaded = loadProgress();
    hydrate(loaded.progress, loaded.notice, loaded.persistable);
    go(bootRoute());
    const onHash = () => {
      const route = parseHash(window.location.hash);
      if (route) go(route);
    };
    const onKey = (e: KeyboardEvent) => onProbeKey(e);
    const onVis = () => {
      document.documentElement.dataset.hidden = document.hidden ? "true" : "false";
    };
    onVis();
    window.addEventListener("hashchange", onHash);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [go, hydrate]);

  useEffect(() => {
    const sync = () => {
      const settings = useSession.getState().progress.settings;
      applyThemeAttr(settings.theme);
      applyMotionAttr(settings.motion);
    };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const theme = window.matchMedia("(prefers-color-scheme: dark)");
    motion.addEventListener("change", sync);
    theme.addEventListener("change", sync);
    void systemPrefersReduced();
    return () => {
      motion.removeEventListener("change", sync);
      theme.removeEventListener("change", sync);
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className={styles.chrome}>
        <div className={styles.brandRow}>
          <button type="button" className={styles.brand} onClick={() => go({ screen: "map" })}>
            <ProbeMark />
            <span>Probe</span>
          </button>
          {activeTopic ? (
            <p className={styles.track} data-track={activeTopic.id}>
              {activeTopic.title}
            </p>
          ) : null}
        </div>
        <nav className={styles.nav} aria-label="App">
          <button type="button" onClick={() => go({ screen: "map" })}>
            Topics
          </button>
          <button type="button" onClick={() => go({ screen: "settings" })}>
            Open settings
          </button>
          <button type="button" onClick={() => setHelp(true)}>
            Open help
          </button>
        </nav>
      </header>
      {notice ? (
        <p className={styles.notice} role="status">
          {notice}{" "}
          <button type="button" onClick={dismissNotice}>
            Dismiss notice
          </button>
        </p>
      ) : null}
      <main id="main" className={styles.main} tabIndex={-1}>
        {screen === "intro" ? <Intro /> : null}
        {screen === "map" ? <TopicPicker /> : null}
        {screen === "topic" ? <TopicIntro /> : null}
        {screen === "topic-scenes" ? <TopicScenes /> : null}
        {screen === "scene" ? <SceneRunner /> : null}
        {screen === "settings" ? <Settings /> : null}
      </main>
      <HelpOverlay />
      {introOpen ? <Intro asDialog /> : null}
    </>
  );
}

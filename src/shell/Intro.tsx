import { useSession } from "../progress/store.ts";

export function Intro({ asDialog = false }: { asDialog?: boolean }) {
  const go = useSession((s) => s.go);
  const setIntro = useSession((s) => s.setIntro);

  const start = () => {
    setIntro(false);
    go({ screen: "scene", sceneId: "01-lost-update", beat: "understand" });
  };

  const body = (
    <>
      <p>
        You will see code fail, learn why, then fix it. The model shows what Java
        allows. It is a model, not the JVM.
      </p>
      <p>
        Eight scenes cover the Java Memory Model. Each scene has five beats:
        understand, visualize, experiment, apply, and verify.
      </p>
      <p>
        Progress stays on this device. Nothing is sent anywhere. You can export
        it from settings.
      </p>
      <button type="button" onClick={start}>
        Start with scene 1
      </button>
    </>
  );

  if (asDialog) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="intro-title"
        style={{
          position: "fixed",
          inset: 0,
          background: "color-mix(in srgb, var(--ink) 40%, transparent)",
          display: "grid",
          placeItems: "center",
          padding: "1rem",
        }}
      >
        <div style={{ background: "var(--paper)", padding: "1.25rem", maxWidth: "36rem" }}>
          <h1 id="intro-title">Probe</h1>
          {body}
          <p>
            <button type="button" onClick={() => setIntro(false)}>
              Close intro
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <section>
      <h1>Probe</h1>
      {body}
    </section>
  );
}

import { useRef, useState } from "react";
import { applyImportedProgress, downloadProgress } from "../progress/exportImport.ts";
import { useSession } from "../progress/store.ts";
import styles from "./Settings.module.css";

export function Settings() {
  const progress = useSession((s) => s.progress);
  const persistable = useSession((s) => s.persistable);
  const setMotion = useSession((s) => s.setMotion);
  const setTheme = useSession((s) => s.setTheme);
  const replaceProgress = useSession((s) => s.replaceProgress);
  const resetProgress = useSession((s) => s.resetProgress);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const onImport = async (file: File) => {
    const text = await file.text();
    const merged = applyImportedProgress(progress, text);
    if (!merged) {
      setImportError("That file is not valid Probe progress. Nothing was changed.");
      return;
    }
    setImportError(null);
    replaceProgress(merged);
  };

  return (
    <section className={styles.wrap}>
      <h1>Settings</h1>
      {!persistable ? (
        <p>Progress will not persist on this device.</p>
      ) : (
        <p>Progress is stored only in this browser.</p>
      )}

      <h2>Motion</h2>
      <div className={styles.seg} role="group" aria-label="Motion">
        {(["system", "reduced", "full"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={progress.settings.motion === v}
            onClick={() => setMotion(v)}
          >
            {v === "system" ? "System" : v === "reduced" ? "Reduced" : "Full"}
          </button>
        ))}
      </div>

      <h2>Theme</h2>
      <div className={styles.seg} role="group" aria-label="Theme">
        {(["system", "light", "dark"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={progress.settings.theme === v}
            onClick={() => setTheme(v)}
          >
            {v === "system" ? "System" : v === "light" ? "Light" : "Dark"}
            <span className={styles.swatch} data-theme-preview={v} aria-hidden="true" />
          </button>
        ))}
      </div>
      <select
        className="visually-hidden"
        aria-label="Theme"
        value={progress.settings.theme}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "system" || v === "light" || v === "dark") setTheme(v);
        }}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
      <select
        className="visually-hidden"
        aria-label="Motion"
        value={progress.settings.motion}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "system" || v === "reduced" || v === "full") setMotion(v);
        }}
      >
        <option value="system">System</option>
        <option value="reduced">Reduced</option>
        <option value="full">Full</option>
      </select>

      <h2>Progress</h2>
      <p>
        <button type="button" onClick={() => downloadProgress(progress)}>
          Export progress
        </button>{" "}
        <button type="button" onClick={() => fileRef.current?.click()}>
          Import progress
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onImport(file);
            e.target.value = "";
          }}
        />
      </p>
      {importError ? <p role="alert">{importError}</p> : null}

      <h2>Reset</h2>
      {!confirmReset ? (
        <button type="button" onClick={() => setConfirmReset(true)}>
          Reset progress
        </button>
      ) : (
        <p>
          This erases saved beats, predictions, and settings on this device. It cannot be undone.
          <br />
          <button
            type="button"
            onClick={() => {
              resetProgress();
              setConfirmReset(false);
            }}
          >
            Erase saved progress
          </button>{" "}
          <button type="button" onClick={() => setConfirmReset(false)}>
            Keep progress
          </button>
        </p>
      )}
    </section>
  );
}

import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";

/** Hosts allowed in source. Empty production list until a domain is chosen with a written reason. */
const ALLOWED_HOSTS: string[] = ["localhost"];

/** Namespace URIs that are not network calls. */
const NAMESPACE_HOSTS = new Set(["www.w3.org", "www.w3.org."]);

const FORBIDDEN = ["fetch(", "XMLHttpRequest"];

function walk(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

function isText(path: string): boolean {
  return /\.(ts|tsx|js|jsx|mjs|cjs|html|css|json|md|svg)$/.test(path);
}

function exists(root: string): boolean {
  try {
    statSync(root);
    return true;
  } catch {
    return false;
  }
}

const roots = ["src", "index.html"];
if (exists("dist")) roots.push("dist");

const files = roots.flatMap((root) => {
  const st = statSync(root);
  return st.isDirectory() ? walk(root) : [root];
});

const hostPattern = /https?:\/\/([^/\s"'`]+)/gi;
const failures: string[] = [];

for (const file of files) {
  if (!isText(file)) continue;
  if (basename(file) === "check-no-network.ts") continue;
  // Vendor chunks contain React internals and xmlns strings; app code is in src/.
  if (file.includes(`${join("dist", "assets")}`)) continue;
  // Citation hrefs in story files. The app never fetches them.
  const skipHosts = basename(file) === "story.ts";
  const text = readFileSync(file, "utf8");
  for (const token of FORBIDDEN) {
    if (text.includes(token)) {
      failures.push(`${file}: contains ${token}`);
    }
  }
  if (!skipHosts) {
    for (const match of text.matchAll(hostPattern)) {
      const host = (match[1]?.split(":")[0] ?? "").toLowerCase();
      if (!host) continue;
      if (ALLOWED_HOSTS.includes(host) || NAMESPACE_HOSTS.has(host)) continue;
      failures.push(`${file}: disallowed host ${host}`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

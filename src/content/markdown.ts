export function copySections(markdown: string): Record<string, string> {
  const sections: Record<string, string> = {};
  let current = "intro";
  const buf: string[] = [];
  const flush = () => {
    sections[current] = buf.join("\n").trim();
    buf.length = 0;
  };
  for (const line of markdown.split("\n")) {
    const h = /^##\s+(.+)$/.exec(line);
    if (h?.[1]) {
      flush();
      current = h[1].trim().toLowerCase();
      continue;
    }
    buf.push(line);
  }
  flush();
  return sections;
}

export function paragraphSentenceCount(text: string): number {
  const paras = text.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
  let max = 0;
  for (const p of paras) {
    const n = p.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length;
    if (n > max) max = n;
  }
  return max;
}

export function copyForBeat(markdown: string, beat: string): string {
  const key = beat.toLowerCase();
  const sections = copySections(markdown);
  return sections[key] ?? "";
}

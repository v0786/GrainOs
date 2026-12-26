import fs from "fs";
import path from "path";
import { RetrievedChunk } from "./types";
import { cacheGet, cacheSet, cacheKey, TTL } from "./cache";

const DEFAULT_SOURCES = [
  "docs/v2/BUSINESS_RULES.md",
  "docs/v2/WEEKLY-PROCUREMENT.md",
  "docs/v2/SOCIAL-AUTOMATION.md",
  "docs/v2/PRD.md",
  "docs/v2/INTEGRATIONS.md",
];

function readDoc(relPath: string): string {
  try {
    const abs = path.join(process.cwd(), relPath);
    return fs.readFileSync(abs, "utf8");
  } catch {
    return "";
  }
}

function chunkText(text: string, maxLen = 900): string[] {
  const lines = text.split(/\r?\n/);
  const chunks: string[] = [];
  let buf = "";
  for (const line of lines) {
    const next = (buf ? buf + "\n" : "") + line;
    if (next.length > maxLen) {
      if (buf) chunks.push(buf.trim());
      buf = line;
    } else {
      buf = next;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks.filter(Boolean);
}

function scoreChunk(query: string, chunk: string): number {
  const q = query.toLowerCase().split(/[^a-z0-9₹]+/).filter((t) => t.length > 2);
  if (q.length === 0) return 0;
  const hay = chunk.toLowerCase();
  let score = 0;
  for (const term of q) {
    if (hay.includes(term)) score += 1;
  }
  // small boosts for key policy terms
  const boosts = ["cutoff", "threshold", "quote", "payment", "cod", "prepayment", "delivery", "refund", "consent", "whatsapp", "price", "markup"];
  for (const b of boosts) {
    if (hay.includes(b) && query.toLowerCase().includes(b)) score += 1.5;
  }
  return score;
}

export async function retrieveContext(query: string, maxChunks = 4): Promise<RetrievedChunk[]> {
  const key = cacheKey(["rag", query, maxChunks]);
  const cached = cacheGet<RetrievedChunk[]>(key);
  if (cached) return cached;

  const chunks: RetrievedChunk[] = [];
  for (const src of DEFAULT_SOURCES) {
    const text = readDoc(src);
    if (!text) continue;
    for (const c of chunkText(text)) {
      const score = scoreChunk(query, c);
      if (score > 0) chunks.push({ source: src, content: c, score });
    }
  }

  chunks.sort((a, b) => b.score - a.score);
  const top = chunks.slice(0, maxChunks);
  cacheSet(key, top, TTL.long);
  return top;
}

export function formatContext(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) return "No retrieved policy context.";
  return chunks
    .map((c, i) => `[Context ${i + 1} | ${c.source}]\n${c.content}`)
    .join("\n\n");
}

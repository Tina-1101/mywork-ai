/**
 * 文本解析与分块
 * V1.0 支持：TXT / Markdown / CSV 直接按文本解析分块
 * PDF / Word / Excel：标记为 unsupported，表结构已预留，解析在后续迭代接入
 */

export const PARSEABLE_TYPES = new Set([
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
]);

export const TEXT_EXTENSIONS = new Set([
  "txt", "md", "markdown", "csv", "json", "log",
]);

export function isParseableFile(name: string, mimeType?: string | null): boolean {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (TEXT_EXTENSIONS.has(ext)) return true;
  return PARSEABLE_TYPES.has(mimeType ?? "");
}

/** 按长度分块，块间保留少量重叠，保证上下文连续 */
export function chunkText(text: string, chunkSize = 800, overlap = 100): string[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];
  if (clean.length <= chunkSize) return [clean];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(start + chunkSize, clean.length);
    // 尽量在换行或句号处断开，避免句子被拦腰截断
    if (end < clean.length) {
      const slice = clean.slice(start, end);
      const breakPos = Math.max(slice.lastIndexOf("\n"), slice.lastIndexOf("。"), slice.lastIndexOf("."));
      if (breakPos > chunkSize * 0.5) end = start + breakPos + 1;
    }
    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
    start = end - overlap;
  }
  return chunks.filter((c) => c.length > 0);
}

/** CSV 简单处理：保留原始行文本，分块逻辑一致 */
export function normalizeCsv(text: string): string {
  return text;
}

/**
 * Burmese-aware matching (same folding as the website's customer picker):
 * NFC, lower-case, drop spaces/punctuation, fold look-alike letters (ြ→ျ,
 * ဉ→ဥ, ၀→ဝ) and ignore tone marks (့ း), so small spelling differences
 * still find the customer. Phone numbers match on 3+ typed digits.
 */
export function fold(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s.,\-_/()]+/g, "")
    .replace(/ြ/g, "ျ")
    .replace(/ဉ/g, "ဥ")
    .replace(/၀/g, "ဝ")
    .replace(/[့း]/g, "");
}

export function matches(query: string, name: string, phone?: string | null): boolean {
  const q = fold(query);
  if (!q) return true;
  if (fold(name).includes(q)) return true;
  const digits = query.replace(/\D/g, "");
  return digits.length >= 3 && (phone ?? "").replace(/\D/g, "").includes(digits);
}

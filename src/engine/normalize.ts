/**
 * Pure client-side text normalization, 10-script regional digit conversion,
 * and anti-obfuscation helpers. Never logs or persists user input.
 */

const ZERO_WIDTH_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

// Unicode digit blocks (0..9) for all 8 Indic scripts + fullwidth digits
const DIGIT_BASES = [
  0x0966, // Devanagari (Hindi / Marathi): ०-९
  0x09E6, // Bengali: ০-৯
  0x0A66, // Gurmukhi (Punjabi): ੦-੯
  0x0AE6, // Gujarati: ૦-૯
  0x0BE6, // Tamil: ௦-௯
  0x0C66, // Telugu: ౦-౯
  0x0CE6, // Kannada: ೦-೯
  0x0D66, // Malayalam: ൦-൯
  0xFF10, // Fullwidth: ０-９
];

export function normalizeDigits(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    let replaced = false;
    for (const base of DIGIT_BASES) {
      if (code >= base && code <= base + 9) {
        out += String(code - base);
        replaced = true;
        break;
      }
    }
    if (!replaced) out += input[i];
  }
  return out;
}

/**
 * Collapses deliberate letter spacing tricks such as:
 * "O T P" -> "otp", "A.P.K" -> "apk", "K-Y-C" -> "kyc", "f e e" -> "fee"
 */
export function collapseSpacedTokens(input: string): string {
  let out = input;
  out = out.replace(
    /\b([a-zA-Z])(?:[\s._-]+[a-zA-Z]){2,9}\b/g,
    (match) => match.replace(/[\s._-]+/g, '')
  );
  out = out.replace(
    /\b(a\s*p\s*k|o\s*t\s*p|k\s*y\s*c|u\s*p\s*i|p\s*i\s*n|p\s*a\s*n|c\s*v\s*v|g\s*s\s*t|n\s*o\s*c|f\s*e\s*e|e\s*m\s*i|r\s*b\s*i)\b/gi,
    (m) => m.replace(/\s+/g, '')
  );
  return out;
}

/**
 * Folds common leetspeak characters in ASCII words while leaving Indic scripts untouched.
 */
export function foldLeet(input: string): string {
  return input.replace(/[a-zA-Z013457@$!]{3,}/g, (word) => {
    if (/^\d+$/.test(word)) return word;
    return word
      .replace(/0/g, 'o')
      .replace(/[1!]/g, 'i')
      .replace(/3/g, 'e')
      .replace(/4/g, 'a')
      .replace(/[5$]/g, 's')
      .replace(/7/g, 't')
      .replace(/@/g, 'a');
  });
}

export function normalizeForRules(raw: string): {
  clean: string;
  compact: string;
  lower: string;
  leetFolded: string;
} {
  const base = normalizeDigits(raw.normalize('NFKC').replace(ZERO_WIDTH_RE, ''));
  const clean = base.replace(/\s+/g, ' ').trim();
  const collapsed = collapseSpacedTokens(clean);
  const lower = collapsed.toLowerCase();
  const leetFolded = foldLeet(lower);
  const compact = lower.replace(/[\s._*'"`~^-]+/g, '');
  return { clean, compact, lower, leetFolded };
}

/**
 * Re-normalizes defanged URLs so our static plain-text analyzer can inspect them.
 * Never opens or fetches any link.
 */
export function normalizeDefangedText(raw: string): string {
  return normalizeDigits(raw.normalize('NFKC').replace(ZERO_WIDTH_RE, ''))
    .replace(/\bhxxps?:\/\//gi, (m) => m.toLowerCase().replace('hxxp', 'http'))
    .replace(/\bh\*\*ps?:\/\//gi, (m) => m.toLowerCase().replace('h**p', 'http'))
    .replace(/\[\.\]|\(\.\)|\{\.\}|\s+dot\s+/gi, '.')
    .replace(/\[\/\]|\(\/\)/g, '/');
}

/**
 * Tokenizer for our local Multilingual Naive Bayes classifier across all 10 scripts.
 */
export function tokenizeForML(raw: string): string[] {
  const { lower, leetFolded } = normalizeForRules(raw);
  const tokens: string[] = [];

  if (/hxxps?:\/\//i.test(raw) || /\[\.\]/i.test(raw)) tokens.push('__defanged_url__');
  if (/https?:\/\/|www\./i.test(raw)) tokens.push('__has_url__');
  if (/\.apk\b/i.test(leetFolded)) tokens.push('__apk_token__');
  if (/(?:₹|rs\.?|inr)\s*\d[\d,]*/i.test(lower)) tokens.push('__money_amount__');
  if (/(?:x{2,}|\*{2,})\d{3,4}/i.test(lower)) tokens.push('__masked_account__');
  if (/(?:\+91[\s-]*)?[6-9]\d{9}\b/.test(lower.replace(/\s+/g, ''))) tokens.push('__mobile_num__');

  const wordRe = /[\p{L}\p{M}\p{N}]+/gu;
  const matches = leetFolded.match(wordRe) ?? [];
  for (const w of matches) {
    if (w.length < 2) continue;
    if (/^\d+$/.test(w)) continue;
    tokens.push(w);
  }

  const limit = Math.min(matches.length, 48);
  for (let i = 0; i < limit - 1; i++) {
    const a = matches[i];
    const b = matches[i + 1];
    if (a.length >= 2 && b.length >= 2 && !/^\d+$/.test(a) && !/^\d+$/.test(b)) {
      tokens.push(`${a}_${b}`);
    }
  }

  return tokens;
}

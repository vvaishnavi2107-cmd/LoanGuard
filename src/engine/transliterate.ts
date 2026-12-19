import type { LangCode } from '../data/langMeta';
import { getLangMeta } from '../data/langMeta';

/**
 * 100% offline Indic-to-Latin phonetic transliterator for Web Speech API fallback.
 * Covers all 8 Indic scripts used by LoanGuard (Devanagari, Bengali, Gurmukhi,
 * Gujarati, Tamil, Telugu, Kannada, Malayalam) using Unicode block-offset tables.
 * Used ONLY when the user's browser lacks a native TTS voice for the selected locale.
 */

// Standard ISCII-aligned offset -> phonetic Latin across Indic Unicode blocks
const INDIC_BLOCKS = [
  { base: 0x0900, name: 'devanagari' }, // Hindi, Marathi
  { base: 0x0980, name: 'bengali' },    // Bengali
  { base: 0x0A00, name: 'gurmukhi' },   // Punjabi
  { base: 0x0A80, name: 'gujarati' },   // Gujarati
  { base: 0x0B80, name: 'tamil' },      // Tamil
  { base: 0x0C00, name: 'telugu' },     // Telugu
  { base: 0x0C80, name: 'kannada' },    // Kannada
  { base: 0x0D00, name: 'malayalam' },  // Malayalam
];

const OFFSET_SIGNS: Record<number, string> = {
  0x01: 'n', // chandrabindu
  0x02: 'n', // anusvara
  0x03: 'h', // visarga
};

const OFFSET_VOWELS: Record<number, string> = {
  0x05: 'a', 0x06: 'aa', 0x07: 'i', 0x08: 'ee', 0x09: 'u', 0x0A: 'oo',
  0x0B: 'ru', 0x0E: 'e', 0x0F: 'e', 0x10: 'ai', 0x12: 'o', 0x13: 'o', 0x14: 'au',
};

const OFFSET_CONSONANTS: Record<number, string> = {
  0x15: 'k', 0x16: 'kh', 0x17: 'g', 0x18: 'gh', 0x19: 'ng',
  0x1A: 'ch', 0x1B: 'chh', 0x1C: 'j', 0x1D: 'jh', 0x1E: 'ny',
  0x1F: 't', 0x20: 'th', 0x21: 'd', 0x22: 'dh', 0x23: 'n',
  0x24: 't', 0x25: 'th', 0x26: 'd', 0x27: 'dh', 0x28: 'n', 0x29: 'n',
  0x2A: 'p', 0x2B: 'ph', 0x2C: 'b', 0x2D: 'bh', 0x2E: 'm',
  0x2F: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l', 0x33: 'l', 0x34: 'zh',
  0x35: 'v', 0x36: 'sh', 0x37: 'sh', 0x38: 's', 0x39: 'h',
};

const OFFSET_MATRAS: Record<number, string> = {
  0x3E: 'aa', 0x3F: 'i', 0x40: 'ee', 0x41: 'u', 0x42: 'oo',
  0x43: 'ru', 0x44: 'roo', 0x46: 'e', 0x47: 'e', 0x48: 'ai',
  0x4A: 'o', 0x4B: 'o', 0x4C: 'au',
};

const OFFSET_VIRAMA = 0x4D;
const OFFSET_NUKTA = 0x3C;

// Script-specific extras outside the core ISCII offsets
const SPECIAL_CHARS: Record<number, string> = {
  0x09DC: 'r', 0x09DD: 'rh', 0x09DF: 'y', // Bengali
  0x0A59: 'kh', 0x0A5A: 'gh', 0x0A5B: 'z', 0x0A5C: 'r', 0x0A5E: 'f', // Gurmukhi
  0x0A70: 'n', 0x0A71: '', // Tippi / Addak
  0x0964: '. ', 0x0965: '. ', // Danda / Double Danda
  0x0BFA: '', 0x0950: 'om',
};

function getBlock(code: number): { base: number; name: string } | null {
  for (const b of INDIC_BLOCKS) {
    if (code >= b.base && code <= b.base + 0x7F) return b;
  }
  return null;
}

export function transliterateIndicToLatin(input: string): string {
  const cleaned = input.replace(/[\u200C\u200D]/g, '');
  const chars = [...cleaned];
  let out = '';

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const code = ch.codePointAt(0) ?? 0;

    if (SPECIAL_CHARS[code] !== undefined) {
      out += SPECIAL_CHARS[code];
      continue;
    }

    const block = getBlock(code);
    if (!block) {
      out += ch;
      continue;
    }

    const offset = code - block.base;

    // Regional digits (0x66..0x6F)
    if (offset >= 0x66 && offset <= 0x6F) {
      out += String(offset - 0x66);
      continue;
    }

    if (offset === OFFSET_VIRAMA || offset === OFFSET_NUKTA) {
      continue;
    }

    if (OFFSET_SIGNS[offset] !== undefined) {
      const nextCode = chars[i + 1]?.codePointAt(0) ?? 0;
      const nextBlock = getBlock(nextCode);
      const nextOff = nextBlock ? nextCode - nextBlock.base : -1;
      if (offset === 0x02 && [0x2A, 0x2B, 0x2C, 0x2D, 0x2E].includes(nextOff)) {
        out += 'm';
      } else {
        out += OFFSET_SIGNS[offset];
      }
      continue;
    }

    if (OFFSET_VOWELS[offset] !== undefined) {
      out += OFFSET_VOWELS[offset];
      continue;
    }

    if (OFFSET_CONSONANTS[offset] !== undefined) {
      out += OFFSET_CONSONANTS[offset];

      // Peek past optional nukta
      let lookIdx = i + 1;
      const lookCode = chars[lookIdx]?.codePointAt(0) ?? 0;
      const lookBlock = getBlock(lookCode);
      if (lookBlock && lookCode - lookBlock.base === OFFSET_NUKTA) {
        i = lookIdx;
        lookIdx++;
      }

      const nextCode = chars[lookIdx]?.codePointAt(0) ?? 0;
      const nextBlock = getBlock(nextCode);
      const nextOff = nextBlock && nextBlock.base === block.base ? nextCode - nextBlock.base : -1;

      if (nextOff === OFFSET_VIRAMA) {
        i = lookIdx;
      } else if (nextOff !== -1 && OFFSET_MATRAS[nextOff] !== undefined) {
        out += OFFSET_MATRAS[nextOff];
        i = lookIdx;
      } else if (block.name === 'devanagari' || block.name === 'bengali' || block.name === 'gurmukhi' || block.name === 'gujarati') {
        // Word-final schwa deletion improves Hindi/Marathi/Punjabi/Gujarati/Bengali pronunciation
        const isWordEnd =
          nextBlock === null && (!chars[lookIdx] || /[\s.,!?;:()\-—]/.test(chars[lookIdx]));
        if (!isWordEnd) {
          out += 'a';
        }
      } else {
        // Dravidian scripts preserve inherent 'a' cleanly
        out += 'a';
      }
      continue;
    }

    if (OFFSET_MATRAS[offset] !== undefined) {
      out += OFFSET_MATRAS[offset];
      continue;
    }

    out += ch;
  }

  return out
    .replace(/aa+/g, 'aa')
    .replace(/oo+/g, 'oo')
    .replace(/ee+/g, 'ee')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface VoiceMatchResult {
  voice: SpeechSynthesisVoice | null;
  isNativeMatch: boolean;
}

/**
 * Matches installed browser voices robustly across hyphen/underscore locale tags
 * (e.g. "te-IN", "ta_IN", "kn-IN", "hi-IN") and human-readable voice names.
 */
export function findBestVoice(voices: SpeechSynthesisVoice[], lang: LangCode): VoiceMatchResult {
  if (!voices || voices.length === 0) {
    return { voice: null, isNativeMatch: false };
  }

  const meta = getLangMeta(lang);
  const targetLocale = meta.speechLang.toLowerCase();
  const targetPrefix = lang.toLowerCase();
  const englishName = meta.englishName.toLowerCase();
  const nativeName = meta.nativeLabel.toLowerCase();

  const normLang = (v: SpeechSynthesisVoice) => (v.lang || '').replace(/_/g, '-').toLowerCase();
  const normName = (v: SpeechSynthesisVoice) => (v.name || '').toLowerCase();

  if (lang === 'en') {
    const enIn = voices.find((v) => normLang(v) === 'en-in');
    const enAny = voices.find((v) => normLang(v).startsWith('en'));
    const hit = enIn ?? enAny ?? voices[0] ?? null;
    return { voice: hit, isNativeMatch: Boolean(enIn || enAny) };
  }

  const exact = voices.find((v) => normLang(v) === targetLocale);
  const prefix = voices.find((v) => normLang(v).startsWith(targetPrefix));
  const named = voices.find(
    (v) => normName(v).includes(englishName) || normName(v).includes(nativeName)
  );
  const hit = exact ?? prefix ?? named ?? null;
  return { voice: hit, isNativeMatch: Boolean(hit) };
}

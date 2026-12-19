export type ScriptId =
  | 'latin'
  | 'devanagari'
  | 'kannada'
  | 'telugu'
  | 'tamil'
  | 'gurmukhi'
  | 'malayalam'
  | 'bengali'
  | 'gujarati';

export interface ScriptDetectionResult {
  script: ScriptId;
  label: string;
  likelyLang: 'en' | 'hi' | 'mr' | 'kn' | 'te' | 'ta' | 'pa' | 'ml' | 'bn' | 'gu';
  confidence: number; // 0-100
}

const SCRIPT_RANGES: { id: Exclude<ScriptId, 'latin'>; label: string; re: RegExp }[] = [
  { id: 'devanagari', label: 'Devanagari (हिन्दी / मराठी)', re: /[\u0900-\u097F]/g },
  { id: 'bengali', label: 'Bengali (বাংলা)', re: /[\u0980-\u09FF]/g },
  { id: 'gurmukhi', label: 'Gurmukhi (ਪੰਜਾਬੀ)', re: /[\u0A00-\u0A7F]/g },
  { id: 'gujarati', label: 'Gujarati (ગુજરાતી)', re: /[\u0A80-\u0AFF]/g },
  { id: 'tamil', label: 'Tamil (தமிழ்)', re: /[\u0B80-\u0BFF]/g },
  { id: 'telugu', label: 'Telugu (తెలుగు)', re: /[\u0C00-\u0C7F]/g },
  { id: 'kannada', label: 'Kannada (ಕನ್ನಡ)', re: /[\u0C80-\u0CFF]/g },
  { id: 'malayalam', label: 'Malayalam (മലയാളം)', re: /[\u0D00-\u0D7F]/g },
];

// Distinguish Marathi vs Hindi within Devanagari using characteristic letter 'ळ' and common words
const MARATHI_MARKERS_RE =
  /ळ|(?:आहे|नाही|तुमचे|तुमच्या|कर्ज|शुल्क|करा|पाठवा|कॉल|खाते|त्वरित|मंजूर|मिळेल|केले|केला|घ्या|थांबा|संपर्क|नोंदणी|पडताळणी|बँक)/g;
const HINDI_MARKERS_RE =
  /(?:है|हैं|नहीं|आपका|आपके|लोन|ऋण|फीस|करें|भेजें|तुरंत|पास|मिलेगा|जमा|खोला|बैंक|अपना|अपने|संदेश|चेतावनी|वरना|रुपये)/g;

export function detectScript(rawText: string): ScriptDetectionResult {
  const counts: Record<string, number> = { latin: 0 };
  const latinMatches = rawText.match(/[A-Za-z]/g);
  counts.latin = latinMatches ? latinMatches.length : 0;

  let topScript: ScriptId = 'latin';
  let topCount = 0;
  let totalLetters = counts.latin;
  let topLabel = 'Latin (English)';

  for (const s of SCRIPT_RANGES) {
    const m = rawText.match(s.re);
    const c = m ? m.length : 0;
    counts[s.id] = c;
    totalLetters += c;
    // Prefer Indic script whenever present with meaningful letters (>= 3) so mixed SMS with English bank terms detects accurately
    if (c > topCount) {
      topCount = c;
      topScript = s.id;
      topLabel = s.label;
    }
  }

  // If fewer than 3 Indic letters appear in a predominantly English message, treat as Latin
  if (topScript !== 'latin' && topCount < 3 && counts.latin > topCount * 2) {
    topScript = 'latin';
    topCount = counts.latin;
    topLabel = 'Latin (English)';
  }

  if (topScript === 'latin') {
    const conf = totalLetters > 0 ? Math.round((counts.latin / totalLetters) * 100) : 100;
    return { script: 'latin', label: 'Latin (English)', likelyLang: 'en', confidence: conf };
  }

  const confidence = Math.min(100, Math.round((topCount / Math.max(1, totalLetters)) * 100));

  switch (topScript) {
    case 'devanagari': {
      const mrHits = (rawText.match(MARATHI_MARKERS_RE) ?? []).length;
      const hiHits = (rawText.match(HINDI_MARKERS_RE) ?? []).length;
      const isMarathi = mrHits > hiHits;
      return {
        script: 'devanagari',
        label: isMarathi ? 'Devanagari (मराठी)' : 'Devanagari (हिन्दी)',
        likelyLang: isMarathi ? 'mr' : 'hi',
        confidence,
      };
    }
    case 'kannada':
      return { script: 'kannada', label: topLabel, likelyLang: 'kn', confidence };
    case 'telugu':
      return { script: 'telugu', label: topLabel, likelyLang: 'te', confidence };
    case 'tamil':
      return { script: 'tamil', label: topLabel, likelyLang: 'ta', confidence };
    case 'gurmukhi':
      return { script: 'gurmukhi', label: topLabel, likelyLang: 'pa', confidence };
    case 'malayalam':
      return { script: 'malayalam', label: topLabel, likelyLang: 'ml', confidence };
    case 'bengali':
      return { script: 'bengali', label: topLabel, likelyLang: 'bn', confidence };
    case 'gujarati':
      return { script: 'gujarati', label: topLabel, likelyLang: 'gu', confidence };
  }
}

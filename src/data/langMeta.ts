export type LangCode =
  | 'en'
  | 'hi'
  | 'kn'
  | 'te'
  | 'ta'
  | 'pa'
  | 'mr'
  | 'ml'
  | 'bn'
  | 'gu';

export interface LangMeta {
  code: LangCode;
  nativeLabel: string;
  englishName: string;
  speechLang: string;
  shortTag: string;
  sampleSpeech: string;
}

export const LANG_OPTIONS: LangMeta[] = [
  {
    code: 'en',
    nativeLabel: 'English',
    englishName: 'English',
    speechLang: 'en-IN',
    shortTag: 'EN',
    sampleSpeech: 'English selected. Check loan messages safely on your device.',
  },
  {
    code: 'hi',
    nativeLabel: 'हिन्दी',
    englishName: 'Hindi',
    speechLang: 'hi-IN',
    shortTag: 'HI',
    sampleSpeech: 'हिन्दी चुना गया। अपने डिवाइस पर सुरक्षित रूप से लोन संदेश जांचें।',
  },
  {
    code: 'kn',
    nativeLabel: 'ಕನ್ನಡ',
    englishName: 'Kannada',
    speechLang: 'kn-IN',
    shortTag: 'KN',
    sampleSpeech: 'ಕನ್ನಡ ಆಯ್ಕೆಯಾಗಿದೆ. ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಸುರಕ್ಷಿತವಾಗಿ ಲೋನ್ ಸಂದೇಶ ಪರಿಶೀಲಿಸಿ.',
  },
  {
    code: 'te',
    nativeLabel: 'తెలుగు',
    englishName: 'Telugu',
    speechLang: 'te-IN',
    shortTag: 'TE',
    sampleSpeech: 'తెలుగు ఎంపికైంది. మీ పరికరంలోనే రుణ సందేశాలను సురక్షితంగా పరిశీలించండి.',
  },
  {
    code: 'ta',
    nativeLabel: 'தமிழ்',
    englishName: 'Tamil',
    speechLang: 'ta-IN',
    shortTag: 'TA',
    sampleSpeech: 'தமிழ் தேர்வு செய்யப்பட்டது. உங்கள் சாதனத்திலேயே கடன் செய்திகளை பாதுகாப்பாக சரிபார்க்கவும்.',
  },
  {
    code: 'pa',
    nativeLabel: 'ਪੰਜਾਬੀ',
    englishName: 'Punjabi',
    speechLang: 'pa-IN',
    shortTag: 'PA',
    sampleSpeech: 'ਪੰਜਾਬੀ ਚੁਣੀ ਗਈ ਹੈ। ਆਪਣੇ ਡਿਵਾਈਸ ਤੇ ਲੋਨ ਸੁਨੇਹੇ ਸੁਰੱਖਿਅਤ ਢੰਗ ਨਾਲ ਜਾਂਚੋ।',
  },
  {
    code: 'mr',
    nativeLabel: 'मराठी',
    englishName: 'Marathi',
    speechLang: 'mr-IN',
    shortTag: 'MR',
    sampleSpeech: 'मराठी निवडली आहे. तुमच्या डिव्हाइसवर कर्ज संदेश सुरक्षितपणे तपासा.',
  },
  {
    code: 'ml',
    nativeLabel: 'മലയാളം',
    englishName: 'Malayalam',
    speechLang: 'ml-IN',
    shortTag: 'ML',
    sampleSpeech: 'മലയാളം തിരഞ്ഞെടുത്തു. നിങ്ങളുടെ ഉപകരണത്തിൽ തന്നെ ലോൺ സന്ദേശങ്ങൾ സുരക്ഷിതമായി പരിശോധിക്കുക.',
  },
  {
    code: 'bn',
    nativeLabel: 'বাংলা',
    englishName: 'Bengali',
    speechLang: 'bn-IN',
    shortTag: 'BN',
    sampleSpeech: 'বাংলা নির্বাচিত হয়েছে। আপনার ডিভাইসে নিরাপদে লোন বার্তা যাচাই করুন।',
  },
  {
    code: 'gu',
    nativeLabel: 'ગુજરાતી',
    englishName: 'Gujarati',
    speechLang: 'gu-IN',
    shortTag: 'GU',
    sampleSpeech: 'ગુજરાતી પસંદ થયેલ છે. તમારા ઉપકરણ પર સુરક્ષિત રીતે લોન સંદેશા તપાસો.',
  },
];

export const LANG_CODES: LangCode[] = LANG_OPTIONS.map((o) => o.code);

export function isValidLangCode(val: string | null): val is LangCode {
  return val !== null && (LANG_CODES as string[]).includes(val);
}

export function getLangMeta(code: LangCode): LangMeta {
  return LANG_OPTIONS.find((o) => o.code === code) ?? LANG_OPTIONS[0];
}

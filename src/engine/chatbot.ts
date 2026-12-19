import { TRANSLATIONS, type LangCode } from '../data/i18n';
import { ASK_COPY_CORE, FAQ_ANSWERS_CORE, QUICK_REPLIES_CORE } from '../data/faqCore';
import { ASK_COPY_MORE, FAQ_ANSWERS_MORE, QUICK_REPLIES_MORE } from '../data/faqMore';
import type { AskCopySet, FaqEntry, FaqId, QuickReplyChip } from '../data/faqTypes';
import { analyzeMessage, type ScanResult } from './analyzer';
import { extractRawLinks } from './linkAnalyzer';
import { normalizeForRules } from './normalize';
import { detectSensitiveData } from './sensitiveGuard';

export type { AskCopySet, FaqId, QuickReplyChip };

export const ASK_COPY: Record<LangCode, AskCopySet> = {
  ...ASK_COPY_CORE,
  ...ASK_COPY_MORE,
};

export const QUICK_REPLIES: Record<LangCode, QuickReplyChip[]> = {
  ...QUICK_REPLIES_CORE,
  ...QUICK_REPLIES_MORE,
};

const FAQ_KEYWORDS: Record<FaqId, string[]> = {
  upfront_fee: [
    'fee', 'fees', 'upfront', 'advance', 'processing', 'gst', 'insurance', 'deposit', 'pay', 'charge',
    'फ़ीस', 'फीस', 'शुल्क', 'अग्रिम', 'भुगतान', 'प्रोसेसिंग', 'बीमा',
    'ಶುಲ್ಕ', 'ಮುಂಗಡ', 'ಪಾವತಿ', 'ಹಣ', 'ವಿಮೆ',
    'ఫీజు', 'ముందస్తు', 'చెల్లించా', 'డబ్బు', 'బీమా',
    'கட்டணம்', 'முன்பே', 'செலுத்த', 'பணம்', 'காப்பீடு',
    'ਫ਼ੀਸ', 'ਪਹਿਲਾਂ', 'ਭੁਗਤਾਨ', 'ਬੀਮਾ',
    'शुल्क', 'आगाऊ', 'भरावे', 'पैसे', 'विमा',
    'ഫീസ്', 'മുൻകൂട്ടി', 'അടയ്ക്ക', 'പണം',
    'ফি', 'অগ্রিম', 'টাকা', 'বিমা',
    'ફી', 'અગાઉથી', 'પૈસા', 'વીમા',
  ],
  apk_apps: [
    'apk', 'app', 'apps', 'download', 'install', 'play store', 'whatsapp app', 'sideload',
    'ऐप', 'इंस्टॉल', 'डाउनलोड',
    'ಆ್ಯಪ್', 'ಇನ್‌ಸ್ಟಾಲ್', 'ಡೌನ್‌ಲೋಡ್',
    'యాప్', 'యాప్‌లు', 'ఇన్‌స్టాల్',
    'செயலி', 'செயலிகள்', 'நிறுவ',
    'ਐਪ', 'ਇੰਸਟਾਲ',
    'अ‍ॅप्स', 'अ‍ॅप', 'इन्स्टॉल',
    'ആപ്പ്', 'ആപ്പുകൾ', 'ഇൻസ്റ്റാൾ',
    'অ্যাপ', 'ইনস্টল',
    'એપ', 'ઇન્સ્ટોલ',
  ],
  verify_lender: [
    'real', 'fake', 'verify', 'genuine', 'legit', 'check lender', 'nbfc', 'rbi list', 'official', 'registered',
    'असली', 'नकली', 'जाँच', 'कंपनी', 'पंजीकृत',
    'ನಿಜವೇ', 'ನಕಲಿ', 'ಸಾಲದಾತರು', 'ಪರಿಶೀಲಿಸಿ', 'ನೋಡುವುದು',
    'నిజమైనదో', 'నకిలీ', 'సంస్థ', 'ధృవీకరిం',
    'உண்மையானதா', 'போலி', 'நிறுவனம்', 'சரிபார்',
    'ਅਸਲੀ', 'ਨਕਲੀ', 'ਕੰਪਨੀ', 'ਜਾਂਚੀਏ',
    'खरी', 'बनावट', 'तपासावे', 'कंपनी',
    'യഥാർത്ഥമാണോ', 'വ്യാജ', 'കമ്പനി', 'അറിയാം',
    'আসল', 'ভুয়া', 'ঋণদাতা', 'যাচাই',
    'સાચી', 'નકલી', 'કંપની', 'તપાસવી',
  ],
  cibil_myth: [
    'cibil', 'credit score', 'guaranteed', 'no cibil', '0% interest', 'zero interest', 'instant', 'bad credit',
    'सिबिल', 'गारंटी', 'ब्याज', 'बिन', 'तुरंत',
    'ಸಿಬಿಲ್', 'ಖಚಿತ', 'ಬಡ್ಡಿ', 'ಇಲ್ಲದೆ',
    'సిబిల్', 'గ్యారెంటీ', 'వడ్డీ',
    'சிபில்', 'உறுதியான', 'வட்டி',
    'ਸਿਬਿਲ', 'ਪੱਕਾ', 'ਵਿਆਜ',
    'सिबिल', 'हमीचे', 'व्याज',
    'സിബിൽ', 'ഉറപ്പായ', 'പലിശ',
    'সিবিল', 'নিশ্চিত', 'সুদ',
    'સિબિલ', 'પાકી', 'વ્યાજ',
  ],
  harassment: [
    'threat', 'harass', 'harassment', 'blackmail', 'police', 'legal notice', 'shame', 'contacts', 'call family', 'abuse',
    'धमकी', 'ब्लैकमेल', 'पुलिस', 'परेशान', 'बदनामी', 'वसूली',
    'ಬೆದರಿಕೆ', 'ಪೊಲೀಸ್', 'ಮಾನಹಾನಿ', 'ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್', 'ಕಿರುಕುಳ',
    'బెదిరింపు', 'పోలీస్', 'వేధింపు', 'బ్లాక్‌మెయిల్',
    'மிரட்டல்', 'போலீஸ்', 'தொல்லை',
    'ਧਮਕੀ', 'ਪੁਲਿਸ', 'ਬਦਨਾਮੀ',
    'धमकी', 'पोलीस', 'त्रास',
    'ഭീഷണി', 'പോലീസ്',
    'হুমকি', 'পুলিশ', 'ব্ল্যাকমেইল',
    'ધમકી', 'પોલીસ',
  ],
  shared_otp: [
    'shared', 'gave otp', 'told otp', 'shared otp', 'lost money', 'hacked', 'fraud happened', 'debited', 'scammed',
    'बता दिया', 'दे दिया', 'कट गए', 'OTP बता', 'पैसे कट',
    'ಹಂಚಿಕೊಂಡಿದ್ದೇನೆ', 'ಕೊಟ್ಟೆ', 'ಹಣ ಹೋಯಿತು', 'ಕಡಿತ',
    'చెప్పేశాను', 'ఇచ్చేశాను', 'డబ్బు పోయింది',
    'பகிர்ந்துவிட்டேன்', 'கொடுத்துவிட்டேன்', 'பணம் போனது',
    'ਦੱਸ ਦਿੱਤਾ', 'ਪੈਸੇ ਕੱਟੇ',
    'सांगितला', 'दिला', 'पैसे गेले',
    'പങ്കിട്ടു', 'പണം പോയി',
    'বলে ফেলেছি', 'দিয়ে ফেলেছি', 'টাকা কেটে',
    'આપી દીધો', 'પૈસા કપાયા',
  ],
  report_scam: [
    'report', 'complain', 'complaint', '1930', 'cybercrime', 'helpline', 'sachet', 'where to report',
    'शिकायत', 'रिपोर्ट', 'हेल्पलाइन', 'साइबर',
    'ದೂರು', 'ಸಹಾಯವಾಣಿ', 'ಸೈಬರ್',
    'ఫిర్యాదు', 'హెల్ప్‌లైన్', 'సైబర్',
    'புகார்', 'உதவி எண்', 'சைபர்',
    'ਸ਼ਿਕਾਇਤ', 'ਸਾਈਬਰ',
    'तक्रार', 'सायबर',
    'പരാതി', 'സൈബർ',
    'অভিযোগ', 'সাইবার',
    'ફરિયાદ', 'સાયબર',
  ],
  kyc_links: [
    'kyc', 'account blocked', 'block account', 'suspend', 'pan link', 'update kyc', 'bit.ly', 'short link',
    'केवाईसी', 'खाता बंद', 'अपडेट',
    'ಕೆವೈಸಿ', 'ಖಾತೆ ಬ್ಲಾಕ್', 'ಅಪ್‌ಡೇಟ್',
    'కేవైసీ', 'ఖాతా బ్లాక్',
    'கேஒய்சி', 'கணக்கு முடக்கம்',
    'ਕੇਵਾਈਸੀ', 'ਖਾਤਾ ਬੰਦ',
    'केवायसी', 'खाते बंद',
    'കെവൈസി', 'അക്കൗണ്ട് ബ്ലോക്ക്',
    'কেওয়াইসি', 'অ্যাকাউন্ট বন্ধ',
    'કેવાયસી', 'ખાતું બંધ',
  ],
  fake_rbi: [
    'rbi approved', 'rbi', 'govt', 'government', 'ministry', 'subsidy', 'scheme', 'endorse', 'certified',
    'प्रमाणित', 'सरकारी', 'योजना', 'मान्यता', 'अनुमोदित',
    'ಅನುಮೋದಿತ', 'ಸರ್ಕಾರಿ', 'ಯೋಜನೆ', 'ದೃಢೀಕೃತ',
    'ఆమోదించిన', 'ప్రభుత్వ', 'పథకం',
    'அங்கீகார', 'அரசு', 'திட்டம்',
    'ਮਨਜ਼ੂਰ', 'ਸਰਕਾਰੀ', 'ਯੋਜਨਾ',
    'मान्यताप्राप्त', 'सरकारी', 'योजना',
    'അംഗീകരിച്ച', 'സർക്കാർ', 'പദ്ധതി',
    'অনুমোদিত', 'সরকারি', 'স্কিম',
    'મંજૂર', 'સરકારી', 'યોજના',
  ],
  check_sms: [
    'check sms', 'scan sms', 'paste sms', 'suspicious sms', 'check message', 'check link', 'scan message',
    'SMS जाँचें', 'संदिग्ध SMS', 'स्कैन', 'जाँच करें',
    'SMS ಪರಿಶೀಲಿಸಿ', 'ಅನುಮಾನಾಸ್ಪದ SMS', 'ಪರಿಶೀಲಿಸಿ',
    'SMS తనిఖీ', 'అనుమానాస్పద SMS',
    'SMS சரிபார்க்க', 'சந்தேகமான SMS',
    'SMS ਜਾਂਚ', 'ਸ਼ੱਕੀ SMS',
    'SMS तपासा', 'संशयास्पद SMS',
    'SMS പരിശോധിക്കുക', 'സംശയാസ്പദമായ SMS',
    'SMS যাচাই', 'সন্দেহজনক SMS',
    'SMS તપાસો', 'શંકાસ્પદ SMS',
  ],
};

function mergeFaqAnswers(id: FaqId): Record<LangCode, string> {
  return { ...FAQ_ANSWERS_CORE[id], ...FAQ_ANSWERS_MORE[id] };
}

export const FAQ_ENTRIES: FaqEntry[] = (Object.keys(FAQ_KEYWORDS) as FaqId[]).map((id) => ({
  id,
  keywords: FAQ_KEYWORDS[id],
  answers: mergeFaqAnswers(id),
}));

function normalizeQueryText(text: string): string {
  return normalizeForRules(text).lower;
}

function tokenizeQuery(text: string): string[] {
  const norm = normalizeQueryText(text);
  return norm
    .split(/[^a-z0-9\u0900-\u0DFF\u0A80-\u0AFF\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]+/i)
    .filter((tok: string) => tok.length >= 2);
}

function scoreFaqMatch(query: string): { id: FaqId; score: number } | null {
  const norm = normalizeQueryText(query);
  const tokens = new Set(tokenizeQuery(query));
  let bestId: FaqId | null = null;
  let bestScore = 0;

  for (const entry of FAQ_ENTRIES) {
    let score = 0;
    for (const kw of entry.keywords) {
      const kwNorm = normalizeQueryText(kw);
      if (!kwNorm) continue;
      if (kwNorm.includes(' ')) {
        if (norm.includes(kwNorm)) score += 0.65;
      } else if (tokens.has(kwNorm)) {
        score += 0.42;
      } else if (kwNorm.length >= 3 && norm.includes(kwNorm)) {
        score += 0.34;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = entry.id;
    }
  }

  if (!bestId || bestScore < 0.28) return null;
  return { id: bestId, score: Math.min(1, bestScore) };
}

function looksLikeMessageToScan(text: string): boolean {
  const trimmed = text.trim();
  const urls = extractRawLinks(trimmed);
  if (urls.length > 0) return true;
  if (trimmed.length >= 55) {
    if (
      /rs\.?|₹|inr|urgent|approved|cibil|apk|otp|kyc|fee|upi|whatsapp|rbi|0%\s*interest|guaranteed|processing|लोन|कर्ज|शुल्क|ಸಾಲ|ಶುಲ್ಕ|రుణం|ఫీజు|கடன்|கட்டணம்|ਲੋਨ|ਫ਼ੀਸ|कर्ज|वായ്പ|লোন|লোণ|લોન/i.test(
        trimmed
      )
    ) {
      return true;
    }
  }
  if (/^\s*(?:from|sender|msg|sms)\s*:/i.test(trimmed)) return true;
  return false;
}

export interface ChatResponse {
  mode: 'sensitive' | 'scan' | 'faq' | 'abstain';
  text: string;
  redactedUserText?: string;
  scanResult?: ScanResult;
  faqId?: FaqId;
}

/**
 * Dual-Mode On-Device Brain (zero external calls, zero logging):
 * 1) Sensitive-Data Guard (redacts & warns without echoing raw secrets)
 * 2) Pasted SMS/URL Scanner (hybrid rules + static link analyzer + Naive Bayes)
 * 3) Exact quick-reply chip lookup or multilingual keyword/stem FAQ match
 * 4) Honest abstention when confidence is low
 */
export function processChatTurn(
  rawInput: string,
  lang: LangCode,
  directFaqId?: FaqId
): ChatResponse {
  const copy = ASK_COPY[lang];
  const t = TRANSLATIONS[lang];

  // 1. Sensitive-Data Guard runs FIRST before anything else
  const sens = detectSensitiveData(rawInput);
  if (sens.triggered) {
    const labels = sens.kinds.map((k) => copy.sensitiveLabels[k]).join(', ');
    return {
      mode: 'sensitive',
      text: copy.sensitiveWarning.replace('{items}', labels),
      redactedUserText: sens.redactedText,
    };
  }

  // 2. Direct quick-reply chip tap
  if (directFaqId) {
    const entry = FAQ_ENTRIES.find((e) => e.id === directFaqId);
    if (entry) {
      return {
        mode: 'faq',
        text: entry.answers[lang],
        faqId: directFaqId,
      };
    }
  }

  // 3. Pasted suspicious message or URL → run full on-device hybrid scanner
  if (looksLikeMessageToScan(rawInput)) {
    const scanOut = analyzeMessage(rawInput);
    const riskyHits = scanOut.ruleHits.filter((h) =>
      scanOut.verdict === 'good' ? true : h.severity !== 'good'
    );
    const lines: string[] = [
      `${copy.scanIntro} ${t.scan.verdictLabels[scanOut.verdict]} (${scanOut.riskScore}/100).`,
    ];
    if (riskyHits.length > 0) {
      lines.push('');
      lines.push(copy.scanReasonsHeader);
      for (const hit of riskyHits.slice(0, 4)) {
        lines.push(`• ${t.rules[hit.id].title}`);
      }
    }
    lines.push('');
    lines.push(`${copy.scanStepsHeader} ${copy.scanSteps[scanOut.verdict]}`);

    return {
      mode: 'scan',
      text: lines.join('\n'),
      scanResult: scanOut,
    };
  }

  // 4. Local FAQ keyword match across all 10 languages
  const exactChip = QUICK_REPLIES[lang].find(
    (c) => normalizeQueryText(c.label) === normalizeQueryText(rawInput)
  );
  if (exactChip) {
    const entry = FAQ_ENTRIES.find((e) => e.id === exactChip.id);
    if (entry) {
      return { mode: 'faq', text: entry.answers[lang], faqId: exactChip.id };
    }
  }

  const faqMatch = scoreFaqMatch(rawInput);
  if (faqMatch) {
    const entry = FAQ_ENTRIES.find((e) => e.id === faqMatch.id)!;
    return {
      mode: 'faq',
      text: entry.answers[lang],
      faqId: faqMatch.id,
    };
  }

  // 5. Honest abstention
  return {
    mode: 'abstain',
    text: copy.abstainReply,
  };
}

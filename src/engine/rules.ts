import { BANK_ALLOWLIST } from '../data/banks';
import type { RuleId } from '../data/i18n';
import type { LinkReport } from './linkAnalyzer';
import { normalizeForRules } from './normalize';

export interface RuleHit {
  id: RuleId;
  severity: 'bad' | 'warn' | 'good';
  points: number;
  evidence?: string;
}

export interface RulesOutput {
  score: number;
  hits: RuleHit[];
  criticalFloor: number;
}

function hasAny(text: string, patterns: RegExp[]): string | undefined {
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[0].trim();
  }
  return undefined;
}

const REGULATED_LENDER_RE =
  /\b(sbi|state bank|hdfc|icici|axis bank|kotak|pnb|punjab national|bank of baroda|bob|canara bank|union bank|indian bank|idfc|indusind|yes bank|federal bank|rbl bank|bandhan bank|bajaj finserv|bajaj finance|tata capital|muthoot|manappuram|aditya birla|l&t finance|ltfs|shriram finance|mahindra finance|piramal finance|rbi|reserve bank|mudra|kreditbee|navi finserv)\b|स्टेट बैंक|एचडीएफसी|आईसीआईसीआई|बँक|ಎಸ್‌ಬಿಐ|ಎಚ್‌ಡಿಎಫ್‌ಸಿ|ఎస్‌బీఐ|எஸ்பிஐ|ਐਸਬੀਆਈ|എസ്ബിഐ|এসবিআই|એસબીઆઈ/i;

const OFFICIAL_HEADER_RE = /\b(?:from|sender)?\s*:?\s*[a-z]{2}-[a-z0-9]{4,8}\b/i;

const PERSONAL_SENDER_RE =
  /(?:from|sender|call|whatsapp|contact|msg|संपर्क|कॉल|ಸಂಪರ್ಕ|ಕರೆ|సంప్రదించ|தொடர்பு|ਸੰਪਰਕ|ബന്ധപ്പെടുക|যোগাযোগ|સંપર્ક)\s*:?\s*(?:\+?91[\s-]*)?[6-9]\d{4}[\s-]?\d{5}|^\s*(?:\+?91[\s-]*)?[6-9]\d{4}[\s-]?\d{5}/im;

export function evaluateRules(rawText: string, linkReports: LinkReport[]): RulesOutput {
  const { clean, lower, leetFolded } = normalizeForRules(rawText);
  const haystack = `${lower} ${leetFolded}`;
  const hits: RuleHit[] = [];
  let risk = 0;
  let criticalFloor = 0;

  // 1. Upfront processing / insurance / GST / registration / generic advance fee across all 10 languages
  const feeEvidence = hasAny(haystack, [
    /\b(?:pay|send|deposit|transfer|upi|gpay|phonepe|paytm)\b.{0,42}\b(?:processing|insurance|gst|file|registration|security|verification|noc|disbursal|disbursement|clearance|activation|token|agreement|stamp|kyc|sanction|unlock|refundable)\s*(?:fee|fees|charge|charges|amount|deposit|money|payment)?\b/i,
    /\b(?:processing|insurance|file|registration|gst|noc|security|activation|verification|agreement|stamp\s*duty|kyc|sanction|unlock|refundable)\s*(?:\+|&|and|\/)?\s*(?:processing|insurance|file|gst|charge|charges|fee|fees|deposit)\b/i,
    /\b(?:pay|send|transfer|deposit|gpay|phonepe|paytm)\s+(?:rs\.?|₹|inr)?\s*\d[\d,]*.{0,42}\b(?:loan|approve|approval|release|unlock|claim|first|before|receive|disburse|upi|now|today)\b/i,
    /\b(?:advance|upfront)\s+(?:fee|fees|charge|charges|payment|deposit|emi|money|amount)\b/i,
    /\b(?:file\s*charge|processing\s*fee|insurance\s*fee|gst\s*fee|gst\s*charge|noc\s*charge|fast[\s-]*track\s*fee)\b/i,
    // Hindi / Marathi (Devanagari)
    /(?:प्रोसेसिंग|फाइल|बीमा|जीएसटी|GST|रजिस्ट्रेशन|नोंदणी|विमा|अग्रिम|आगाऊ|सुरक्षा|सत्यापन)\s*(?:फीस|शुल्क|चार्ज|राशि|रक्कम)/i,
    /(?:फीस|शुल्क|चार्ज).{0,26}(?:जमा|भुगतान|भेजें|पाठवा|भरा|दें|UPI|यूपीआई)/i,
    /(?:₹\s*\d+|रुपये).{0,22}(?:भेजें|पाठवा|भरा|UPI|यूपीआई)/i,
    // Kannada
    /(?:ಪ್ರೊಸೆಸಿಂಗ್|ಫೈಲ್|ವಿಮಾ|ವಿಮೆ|ಜಿಎಸ್‌ಟಿ|GST|ನೋಂದಣಿ|ಮುಂಗಡ)\s*(?:ಶುಲ್ಕ|ಹಣ|ಫೀಸ್|ಚಾರ್ಜ್)/i,
    /(?:ಶುಲ್ಕ|ಹಣ).{0,24}(?:ಪಾವತಿಸಿ|ಕಳುಹಿಸಿ|ಯುಪಿಐ|UPI|ಕಟ್ಟಿ)/i,
    // Telugu
    /(?:ప్రాసెసింగ్|ఫైల్|బీమా|జీఎస్టీ|GST|రిజిస్ట్రేషన్|ముందస్తు)\s*(?:ఫీజు|రుసుము|చార్జ్|డబ్బు)/i,
    // Tamil
    /(?:செயலாக்க|கோப்பு|காப்பீட்டு|காப்பீடு|ஜிஎஸ்டி|GST|பதிவு|முன்பண|முன்கூட்டிய)\s*(?:கட்டணம்|பணம்)/i,
    // Punjabi
    /(?:ਪ੍ਰੋਸੈਸਿੰਗ|ਫਾਈਲ|ਬੀਮਾ|ਜੀਐਸਟੀ|GST|ਰਜਿਸਟ੍ਰੇਸ਼ਨ|ਪੇਸ਼ਗੀ|ਅਗਾਊਂ)\s*(?:ਫ਼ੀਸ|ਫੀਸ|ਚਾਰਜ|ਰਕਮ)/i,
    // Malayalam
    /(?:പ്രോസസിംഗ്|ഫയൽ|ഇൻഷുറൻസ്|ജിഎസ്ടി|GST|രജിസ്ട്രേഷൻ|മുൻകൂർ)\s*(?:ഫീസ്|ചാർജ്|തുക)/i,
    // Bengali
    /(?:প্রসেসিং|ফাইল|বিমা|বীমা|জিএসটি|GST|রেজিস্ট্রেশন|অগ্রিম)\s*(?:ফি|চার্জ|টাকা)/i,
    // Gujarati
    /(?:પ્રોસેસિંગ|ફાઇલ|વીમા|જીએસટી|GST|રજીસ્ટ્રેશન|અગાઉથી|એડવાન્સ)\s*(?:ફી|ચાર્જ|રકમ)/i,
  ]);
  const negatedFee =
    /\b(?:never|does\s+not|doesn'?t|will\s+never|do\s+not)\s+(?:asks?\s+for|charges?|demands?|requests?)\b.{0,48}\b(?:fee|fees|otp|pin|advance|upfront|processing)\b/i.test(
      haystack
    ) ||
    /(?:शुल्क|फीस|ಶುಲ್ಕ|ఫీజు|கட்டணம்|ਫ਼ੀਸ|ਫੀਸ|ഫീസ്|ফি|ફી).{0,28}(?:नहीं\s*मांग|मागत\s*नाही|ಕೇಳುವುದಿಲ್ಲ|ಅడగదు|கேட்பதில்லை|ਨਹੀਂ\s*ਮੰਗ|ചോദിക്കില്ല|চায়\s*না|માંગતી\s*નથી)/i.test(
      clean
    ) ||
    /(?:बैंक|बँक|ಬ್ಯಾಂಕ್|బ్యాంక్|வங்கி|ਬੈਂਕ|ബാങ്ക്|ব্যাংক|બેંક).{0,18}(?:कभी|कधीही|ಎಂದಿಗೂ|ఎప్పుడూ|எப்போதும்|ਕਦੇ|ഒരിക്കലും|কখনো|ક્યારેય).{0,42}(?:शुल्क|फीस|ಶುಲ್ಕ|ఫీజు|கட்டணம்|ਫ਼ੀਸ|ਫੀਸ|ഫീസ്|ফি|ફી)/i.test(
      clean
    );

  if (feeEvidence && !negatedFee) {
    hits.push({ id: 'upfront_fee', severity: 'bad', points: 38, evidence: feeEvidence });
    risk += 38;
    criticalFloor = Math.max(criticalFloor, 68);
  }

  // 2. Guaranteed approval / no CIBIL / 0% interest / instant loan across all 10 languages
  const guaranteeEvidence = hasAny(haystack, [
    /\b(?:guaranteed|100%\s*(?:approved?|approval|sure|confirm)|0%\s*(?:interest|int|apr)|zero\s*interest|no\s*cibil|without\s*cibil|low\s*cibil|zero\s*cibil|bad\s*cibil|no\s*credit\s*check|no\s*documents?|zero\s*paperwork|instant\s*(?:approval|loan|credit|disbursal|cash))\b/i,
    /\b(?:pre[\s-]*approved|approved\s+today|sanctioned\s+instantly)\b.{0,40}(?:rs\.?|₹|inr|\d{4,6})/i,
    /(?:0%|शून्य|zero)\s*(?:ब्याज|व्याज|ಬಡ್ಡಿ|వడ్డీ|வட்டி|ਵਿਆਜ|പലിശ|সুদ|વ્યાજ)/i,
    /(?:बिना\s*सिबिल|बिना\s*CIBIL|सिबिल\s*शिवाय|CIBIL\s*शिवाय|गारंटीड|हमी\s*कर्ज|तुरंत\s*लोन|तात्काळ\s*कर्ज|100%\s*मंजूरी|100%\s*मंजूर|बिना\s*कागजात)/i,
    /(?:CIBIL\s*ಇಲ್ಲದೆ|ಸಿಬಿಲ್\s*ಇಲ್ಲದೆ|ಖಚಿತ\s*ಲೋನ್|ಗ್ಯಾರಂಟಿ|ತಕ್ಷಣ\s*ಲೋನ್|ತಕ್ಷಣ\s*ಮಂಜೂರು|100%\s*ಮಂಜೂರು)/i,
    /(?:CIBIL\s*లేకుండా|సిబిల్\s*లేకుండా|హామీ\s*లోన్|తక్షణ\s*లోన్|100%\s*ఆమోదం|గ్యారంటీ)/i,
    /(?:CIBIL\s*இல்லாமல்|சிபில்\s*இல்லாமல்|உடனடி\s*கடன்|உத்தரவாத|100%\s*ஒப்புதல்)/i,
    /(?:CIBIL\s*ਬਿਨਾਂ|ਬਿਨਾਂ\s*CIBIL|ਬਿਨਾਂ\s*ਸਿਬਿਲ|ਤੁਰੰਤ\s*ਲੋਨ|ਗਾਰੰਟੀਡ|100%\s*ਮਨਜ਼ੂਰ)/i,
    /(?:CIBIL\s*ഇല്ലാതെ|സിബിൽ\s*ഇല്ലാതെ|ഉടൻ\s*ലോൺ|ഗ്യാരണ്ടി|100%\s*അംഗീകാരം)/i,
    /(?:CIBIL\s*ছাড়া|সিবিল\s*ছাড়া|তাৎক্ষণিক\s*লোন|গ্যারান্টিড|100%\s*অনুমোদন)/i,
    /(?:CIBIL\s*વગર|સિબિલ\s*વગર|તાત્કાલિક\s*લોન|ગેરંટીડ|100%\s*મંજૂર)/i,
  ]);
  if (guaranteeEvidence) {
    hits.push({ id: 'guaranteed_no_cibil', severity: 'bad', points: 24, evidence: guaranteeEvidence });
    risk += 24;
  }

  // 3. Urgency & threats across all 10 languages
  const urgencyEvidence = hasAny(haystack, [
    /\b(?:within|in)\s*(?:\d+|one|two|half)\s*(?:min|mins|minute|minutes|hr|hrs|hour|hours)\b/i,
    /\b(?:expires?\s*(?:today|soon|in\s*\d+)|last\s*chance|final\s*(?:notice|warning|call|reminder)|act\s*now|pay\s*immediately|urgent\s*(?:action|notice|loan|kyc|pay)|offer\s*ends?\s*today)\b/i,
    /\b(?:contacts?\s*(?:will\s*be\s*)?(?:informed|called|shared|messaged)|contact\s*list|gallery\s*photos?|defame|police\s*case|arrest\s*warrant|legal\s*action|recovery\s*agent|court\s*notice|blacklist|block(?:ed)?\s*(?:today|in\s*\d+|immediately))\b/i,
    /(?:1\s*घंटे|मिनट\s*में|आज\s*ही|अंतिम\s*चेतावनी|कॉन्टैक्ट्स|संपर्कों|कानूनी\s*कार्रवाई|कायदेशीर\s*कारवाई|पुलिस|पोलीस|वरना|नाहीतर|धमकी)/i,
    /(?:1\s*ಗಂಟೆ|ನಿಮಿಷದಲ್ಲಿ|ಇಂದೇ|ಕೊನೆಯ\s*ಎಚ್ಚರಿಕೆ|ಕಾಂಟ್ಯಾಕ್ಟ್ಸ್|ಕಾನೂನು\s*ಕ್ರಮ|ಪೊಲೀಸ್|ಬೆದರಿಕೆ)/i,
    /(?:1\s*గంట|నిమిషాల్లో|ఈరోజే|చివరి\s*హెచ్చరిక|కాంటాక్ట్స్|చట్టపరమైన\s*చర్య|పోలీస్|బెదిరింపు)/i,
    /(?:1\s*மணி|நிமிடங்களில்|இன்றே|இறுதி\s*எச்சரிக்கை|தொடர்புகளுக்கு|சட்ட\s*நடவடிக்கை|காவல்துறை|மிரட்டல்)/i,
    /(?:1\s*ਘੰਟੇ|ਮਿੰਟ|ਅੱਜ\s*ਹੀ|ਆਖ਼ਰੀ\s*ਚੇਤਾਵਨੀ|ਕਾਂਟੈਕਟਸ|ਕਾਨੂੰਨੀ\s*ਕਾਰਵਾਈ|ਪੁਲਿਸ|ਧਮਕੀ)/i,
    /(?:1\s*മണിക്കൂർ|മിനിറ്റിനുള്ളിൽ|ഇന്നുതന്നെ|അവസാന\s*മുന്നറിയിപ്പ്|കോൺടാക്റ്റുകൾ|നിയമ\s*നടപടി|പോലീസ്|ഭീഷണി)/i,
    /(?:1\s*ঘণ্টা|মিনিটের\s*মধ্যে|আজই|শেষ\s*সতর্কতা|কন্টাক্টস|আইনি\s*ব্যবস্থা|পুলিশ|হুমকি)/i,
    /(?:1\s*કલાક|મિનિટમાં|આજે\s*જ|અંતિમ\s*ચેતવણી|કોન્ટેક્ટ્સ|કાયદેસર\s*કાર્યવાહી|પોલીસ|ધમકી)/i,
  ]);
  if (urgencyEvidence) {
    hits.push({ id: 'urgency_threat', severity: 'bad', points: 24, evidence: urgencyEvidence });
    risk += 24;
  }

  // 4. Requests for OTP, PIN, PAN, Aadhaar, card/bank details, or KYC via link across all 10 languages
  const sensitiveAskEvidence = hasAny(haystack, [
    /\b(?:share|send|enter|submit|verify|update|complete|give|provide|upload|confirm)\b.{0,42}\b(?:otp|mpin|upi\s*pin|atm\s*pin|pin|cvv|password|pan|aadhaar|aadhar|kyc|netbanking|debit\s*card|credit\s*card|bank\s*details|bank\s*login|selfie)\b/i,
    /\b(?:otp|mpin|upi\s*pin|atm\s*pin|cvv|password)\b.{0,24}\b(?:share|send|verify|confirm|required|link|whatsapp|sms|now|here)\b/i,
    /\b(?:kyc|pan|aadhaar|aadhar)\b.{0,28}\b(?:update|verify|expire|expired|suspended|blocked|pending|link|urgent|today)\b/i,
    /\b(?:click\s+(?:here|now|link|below)|tap\s+here)\b.{0,36}\b(?:claim|loan|verify|kyc|unlock|update|approve|cash|credit|now)\b/i,
    /\b(?:account|card|sim|wallet|upi)\b.{0,24}\b(?:will\s+be\s+)?(?:blocked|suspended|frozen|deactivated|closed|cancelled)\b/i,
    /(?:OTP|ओटीपी|PIN|पिन|आधार|पैन|PAN|KYC|केवाईसी|पासवर्ड).{0,26}(?:साझा|भेजें|पाठवा|बताएं|अपडेट|सत्यापित|लिंक|दर्ज|द्या)/i,
    /(?:OTP|ಓಟಿಪಿ|PIN|ಪಿನ್|ಆಧಾರ್|ಪ್ಯಾನ್|PAN|KYC|ಕೆವೈಸಿ).{0,26}(?:ಹಂಚಿಕೊಳ್ಳಿ|ಕಳುಹಿಸಿ|ತಿಳಿಸಿ|ಅಪ್‌ಡೇಟ್|ಲಿಂಕ್|ನಮೂದಿಸಿ)/i,
    /(?:OTP|ఓటీపీ|PIN|పిన్|ఆధార్|పాన్|PAN|KYC|కేవైసీ).{0,26}(?:పంపండి|తెలియజేయండి|అప్‌డేట్|లింక్|నమోదు)/i,
    /(?:OTP|PIN|ஆதார்|பான்|PAN|KYC).{0,26}(?:பகிர|அனுப்ப|புதுப்பிக்க|இணைப்பு|உள்ளிட)/i,
    /(?:OTP|ਓਟੀਪੀ|PIN|ਪਿੰਨ|ਆਧਾਰ|ਪੈਨ|PAN|KYC).{0,26}(?:ਭੇਜੋ|ਸਾਂਝਾ|ਅੱਪਡੇਟ|ਲਿੰਕ|ਦਰਜ)/i,
    /(?:OTP|PIN|ആധാർ|പാൻ|PAN|KYC).{0,26}(?:പങ്കിടുക|അയയ്ക്കുക|അപ്‌ഡേറ്റ്|ലിങ്ക്|നൽകുക)/i,
    /(?:OTP|PIN|আধার|প্যান|PAN|KYC).{0,26}(?:শেয়ার|পাঠান|আপডেট|লিঙ্ক|লিখুন)/i,
    /(?:OTP|PIN|આધાર|પાન|PAN|KYC).{0,26}(?:શેર|મોકલો|અપડેટ|લિંક|દાખલ)/i,
  ]);
  const isNeverShareWarningOnly =
    (/\b(?:never|do\s*not|don'?t)\s+(?:ask|asks|share|send|disclose)\b/i.test(haystack) ||
      /(?:कभी\s*भी?|कधीही|ಎಂದಿಗೂ|ఎప్పుడూ|எப்போதும்|ਕਦੇ|ഒരിക്കലും|কখনো|ક્યારેય).{0,28}(?:साझा\s*न|शेअर\s*करू\s*नका|ಹಂಚಿಕೊಳ್ಳಬೇಡಿ|పంచుకోకండి|பகிர\s*வேண்டாம்|ਸਾਂਝਾ\s*ਨਾ|പങ്കിടരുത്|শেয়ার\s*করবেন\s*না|શેર\s*ન\s*કરો)/i.test(
        clean
      ) ||
      /(?:OTP|ओटीपी|PIN|पिन).{0,22}(?:साझा\s*न\s*करें|मत\s*बताएं|किसी\s*को\s*न\s*दें|शेअर\s*करू\s*नका|ಹಂಚಿಕೊಳ್ಳಬೇಡಿ|పంచుకోకండి|பகிர\s*வேண்டாம்|ਸਾਂਝਾ\s*ਨਾ\s*ਕਰੋ|പങ്കിടരുത്|শেয়ার\s*করবেন\s*না|શેર\s*ન\s*કરો)/i.test(
        clean
      )) &&
    !/(?:https?:|hxxp:|\.xyz|\.top|\.click|\.loan|bit\.ly|tinyurl|wa\.me|\.apk)/i.test(rawText);

  if (sensitiveAskEvidence && !isNeverShareWarningOnly) {
    hits.push({ id: 'sensitive_info', severity: 'bad', points: 32, evidence: sensitiveAskEvidence });
    risk += 32;
    if (linkReports.some((l) => l.status !== 'safe') || urgencyEvidence) {
      criticalFloor = Math.max(criticalFloor, 68);
    }
  }

  // 5. .apk / unknown app install across all 10 languages
  const apkEvidence = hasAny(haystack, [
    /\.apk\b/i,
    /\b(?:install|download|sideload)\b.{0,36}\b(?:apk|unknown\s*source|direct\s*link|whatsapp\s*file|app\s*file)\b/i,
    /\b(?:not\s*(?:on|from)|do\s*not\s*search|bypass|outside)\s*(?:the\s*)?(?:google\s*)?play\s*store\b/i,
    /\ballow\s*(?:all\s*)?(?:contacts?|sms|gallery|storage|camera)\s*access\b/i,
    /(?:प्ले\s*स्टोर|ಪ್ಲೇ\s*ಸ್ಟೋರ್|ప్లే\s*స్టోర్|பிளே\s*ஸ்டோர்|ਪਲੇ\s*ਸਟੋਰ|പ്ലേ\s*സ്റ്റോർ|প্লে\s*স্টোর|પ્લે\s*સ્ટોર).{0,20}(?:बाहर|बाहेर|ಹೊರಗೆ|బయట|வெளி|ਬਾਹਰ|പുറത്ത്|বাইরে|બહાર)/i,
  ]);
  if (apkEvidence) {
    hits.push({ id: 'apk_install', severity: 'bad', points: 42, evidence: apkEvidence });
    risk += 42;
    criticalFloor = Math.max(criticalFloor, 72);
  }

  // 6. Fake RBI / Government endorsement claims (NEW!)
  const fakeGovtEvidence = hasAny(haystack, [
    /\b(?:rbi|reserve\s*bank|govt|government|pm\s*modi|pradhan\s*mantri|mudra\s*scheme|ministry\s*of\s*finance|npci)\b.{0,36}\b(?:approved?|certified|verified|registered|endorsed|sponsored|direct\s*cash|whatsapp\s*loan|instant\s*loan|guaranteed|0%|offer|scheme\s*loan|bonus|subsidy)\b/i,
    /\b(?:govt|rbi)\s*(?:certified|approved|licensed)\s*(?:loan|agent|whatsapp|instant)\b/i,
    /(?:RBI|आरबीआई|सरकारी|सरकार|प्रधानमंत्री|ಆರ್‌ಬಿಐ|ಸರ್ಕಾರಿ|ఆర్బీఐ|ప్రభుత్వ|ரிசர்வ்|அரசு|ਆਰਬੀਆਈ|ਸਰਕਾਰੀ|ആർബിഐ|സർക്കാർ|আরবিআই|সরকারি|આરબીઆઈ|સરકારી).{0,32}(?:प्रमाणित|मंजूर|मंजूरी|अनुमोदित|ऑफर|ಅನುಮೋದಿತ|ಆಫರ್|ఆమోదిత|ఆఫర్|ஒப்புதல்|சலுகை|ਮਨਜ਼ੂਰ|ਆਫ਼ਰ|അംഗീകൃത|ഓഫർ|অনুমোদিত|অফার|મંજૂર|ઑફર)/i,
  ]);
  const officialRbiReference =
    linkReports.some((l) => l.apex === 'rbi.org.in' || l.apex === 'sachet.rbi.org.in') ||
    /\b(?:check|verify)\s+(?:on|at)\s+(?:rbi\.org\.in|sachet\.rbi\.org\.in)\b/i.test(haystack);

  if (fakeGovtEvidence && !officialRbiReference && !negatedFee) {
    hits.push({ id: 'fake_rbi_govt', severity: 'bad', points: 26, evidence: fakeGovtEvidence });
    risk += 26;
  }

  // 7. Unofficial sender / personal mobile / WhatsApp / Telegram
  const hasPersonalSender = PERSONAL_SENDER_RE.test(clean);
  const hasChatAppPush =
    /\b(?:whatsapp|telegram|wa\.me|dm\s+us\s+on|reply\s+yes\s+on)\b/i.test(haystack) ||
    /(?:व्हाट्सऐप|व्हाट्सएप|टेलीग्राम|ವಾಟ್ಸಾಪ್|వాట్సాప్|வாட்ஸ்அப்|ਵਟਸਐਪ|വാട്ട്സ്ആപ്പ്|হোয়াটসঅ্যাপ|વોટ્સએપ)/i.test(
      clean
    );
  const hasOfficialHeader = OFFICIAL_HEADER_RE.test(clean) && !hasPersonalSender;

  if (hasPersonalSender || (hasChatAppPush && !hasOfficialHeader)) {
    hits.push({
      id: 'unofficial_sender',
      severity: 'warn',
      points: hasPersonalSender ? 16 : 12,
      evidence: hasPersonalSender ? '10-digit mobile sender' : 'WhatsApp/Telegram channel',
    });
    risk += hasPersonalSender ? 16 : 12;
  }

  // 8. Missing lender / RBI registration details
  const isLoanPitch =
    /\b(?:loan|credit|emi|sanction|disburse|disbursal|approved|kyc|cibil|lending)\b|लोन|ऋण|कर्ज|ಲೋನ್|ಸಾಲ|లోన్|రుణం|கடன்|ਲੋਨ|ലോൺ|লোন|ঋণ|લોન/i.test(
      haystack
    );
  const hasKnownLender = REGULATED_LENDER_RE.test(haystack);
  const hasRbiMention = /\b(?:rbi[\s-]*registered|nbfc\s*reg|cin[\s:]*u\d{5})\b/i.test(haystack);
  const hasForeignImpersonationLink = linkReports.some((l) =>
    l.flags.some((f) => f.id === 'lookalike_domain' || f.id === 'brand_in_foreign_host')
  );

  if (isLoanPitch && !hasKnownLender && !hasRbiMention && (risk >= 16 || linkReports.length > 0)) {
    hits.push({ id: 'missing_lender', severity: 'warn', points: 10 });
    risk += 10;
  }

  // --- Balanced Positive Legitimacy Signals ---
  const hasOfficialLink = linkReports.some((l) => l.status === 'safe' && l.matchedOfficial);
  const mentionsOfficialDomainInText = BANK_ALLOWLIST.some((e) => {
    const escaped = e.domain.replace(/\./g, '\\.');
    return new RegExp(`(?:^|[^a-z0-9.-])${escaped}(?=$|[^a-z0-9.-])`, 'i').test(lower);
  });
  const hasAnyBadRuleNow = hits.some((h) => h.severity === 'bad');
  if ((hasOfficialLink || mentionsOfficialDomainInText) && !hasForeignImpersonationLink && !hasAnyBadRuleNow) {
    hits.push({
      id: 'official_domain',
      severity: 'good',
      points: -14,
      evidence: linkReports.find((l) => l.matchedOfficial)?.matchedOfficial,
    });
    risk -= 14;
  }

  const hasOtpWarning =
    /\b(?:never|do\s*not|don'?t)\s+asks?\s+(?:you\s+)?for\s+(?:otp|pin|password|cvv|advance\s*fee)\b/i.test(
      haystack
    ) ||
    /\b(?:never\s+share\s+(?:your\s+)?(?:otp|pin|cvv|password))\b/i.test(haystack) ||
    /(?:कभी\s*भी?\s*OTP|कधीही\s*OTP|OTP\s*ಹಂಚಿಕೊಳ್ಳಬೇಡಿ|OTP\s*పంచుకోకండి|OTP\s*பகிர\s*வேண்டாம்|OTP\s*ਸਾਂਝਾ\s*ਨਾ|OTP\s*പങ്കിടരുത്|OTP\s*শেয়ার\s*করবেন\s*না|OTP\s*શેર\s*ન\s*કરો)/i.test(
      clean
    );
  if (hasOtpWarning && criticalFloor === 0 && !hasAnyBadRuleNow) {
    hits.push({ id: 'otp_warning_present', severity: 'good', points: -10 });
    risk -= 10;
  }

  const isRoutineEmi =
    /\b(?:emi|instalment|installment|statement|bill)\b/i.test(haystack) &&
    /\b(?:a\/c|acct|account)\s*(?:no\.?|number)?\s*(?:x{2,}|\*{2,}|ending)\s*\d{3,4}\b/i.test(
      haystack
    ) &&
    /\b(?:due\s+on|scheduled\s+on|debited\s+on|auto[\s-]*debit|sufficient\s+balance)\b/i.test(
      haystack
    );
  if (isRoutineEmi && criticalFloor === 0 && !hasForeignImpersonationLink && !hasAnyBadRuleNow) {
    hits.push({ id: 'emi_reminder_pattern', severity: 'good', points: -16 });
    risk -= 16;
  }

  // Calibrated safety floors so pasted scam/suspicious messages never get downgraded to "Likely safe"
  const badHitCount = hits.filter((h) => h.severity === 'bad').length;
  if (badHitCount >= 2) {
    criticalFloor = Math.max(criticalFloor, 68);
  } else if (badHitCount === 1) {
    criticalFloor = Math.max(criticalFloor, 46);
  } else if (hasPersonalSender && (isLoanPitch || linkReports.some((l) => l.status !== 'safe'))) {
    criticalFloor = Math.max(criticalFloor, 38);
  }

  if (hasOfficialHeader && hits.every((h) => h.severity === 'good')) {
    risk = Math.min(risk, 4);
  }

  const score = Math.max(0, Math.min(100, Math.round(risk)));
  return { score, hits, criticalFloor };
}

import { tokenizeForML } from './normalize';

export interface MLTokenContribution {
  token: string;
  weight: number;
}

export interface MLOutput {
  scamProb: number;
  topTokens: MLTokenContribution[];
}

interface TrainSample {
  label: 'scam' | 'legit';
  text: string;
}

/**
 * Curated synthetic training corpus across ALL 10 supported LoanGuard languages
 * (en, hi, kn, te, ta, pa, mr, ml, bn, gu). Zero Hinglish.
 * Kept strictly separate from holdoutEval.ts!
 */
const TRAINING_CORPUS: TrainSample[] = [
  // English
  { label: 'scam', text: 'Congratulations pre-approved Rs 50000 instant personal loan no CIBIL check 0% interest guaranteed approval pay processing fee Rs 1299 first' },
  { label: 'scam', text: 'Urgent RBI govt approved loan sanctioned Rs 100000 pay GST insurance charge within 1 hour to release funds' },
  { label: 'scam', text: 'Install QuickLoan.apk from bit.ly link outside Play Store allow contacts and SMS access for instant cash' },
  { label: 'scam', text: 'Your KYC is blocked verify PAN Aadhaar and OTP immediately on sbi-kyc-update.xyz or account closed today' },
  { label: 'scam', text: 'Final warning pay overdue loan immediately or we will call all your contacts and send gallery photos legal action police' },
  { label: 'scam', text: 'Easy cash loan zero paperwork 100% approval send NOC charge Rs 1500 via UPI before disbursal' },
  { label: 'legit', text: 'Dear Customer reminder your Personal Loan EMI of Rs 6420 for Loan A/c XX4819 is due on 05 Jan keep sufficient balance' },
  { label: 'legit', text: 'HDFC Bank never asks for OTP PIN password CVV or advance fee over SMS call or email' },
  { label: 'legit', text: 'Thank you for your EMI payment of Rs 4850 received for Loan A/c XX2104 updated balance visible on sbi.co.in' },
  { label: 'legit', text: 'Visit your nearest SBI branch with original documents if you wish to apply for a personal loan check eligibility online' },

  // Hindi (Devanagari)
  { label: 'scam', text: 'बधाई हो आपका 50000 रुपये तुरंत लोन बिना सिबिल और 0% ब्याज पर पास हो गया है पहले 999 प्रोसेसिंग फीस जमा करें' },
  { label: 'scam', text: 'RBI प्रमाणित ऑफर 1 घंटे में जीएसटी और बीमा शुल्क यूपीआई करें वरना कॉन्टैक्ट्स को कॉल और कानूनी कार्रवाई होगी' },
  { label: 'scam', text: 'प्ले स्टोर के बाहर से apk ऐप इंस्टॉल करें और केवाईसी अपडेट हेतु ओटीपी आधार पैन लिंक पर दर्ज करें' },
  { label: 'legit', text: 'प्रिय ग्राहक आपके ऋण खाते XX4819 की मासिक EMI 6420 रुपये 5 तारीख को देय है कृपया पर्याप्त बैलेंस रखें' },
  { label: 'legit', text: 'बैंक कभी भी SMS या कॉल पर आपका OTP पिन पासवर्ड या अग्रिम शुल्क नहीं मांगता sbi.co.in पर जांचें' },
  { label: 'legit', text: 'धन्यवाद आपका 4800 रुपये का EMI भुगतान प्राप्त हुआ अधिक जानकारी आधिकारिक ऐप पर देखें' },

  // Kannada
  { label: 'scam', text: 'ಅಭಿನಂದನೆಗಳು ಸಿಬಿಲ್ ಇಲ್ಲದೆ 0% ಬಡ್ಡಿಯಲ್ಲಿ 50000 ತಕ್ಷಣ ಲೋನ್ ಮಂಜೂರಾಗಿದೆ ಮೊದಲು 999 ಪ್ರೊಸೆಸಿಂಗ್ ಶುಲ್ಕ ಪಾವತಿಸಿ' },
  { label: 'scam', text: 'ಆರ್‌ಬಿಐ ಅನುಮೋದಿತ ಆಫರ್ ಪ್ಲೇ ಸ್ಟೋರ್ ಹೊರಗೆ apk ಆಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ ಓಟಿಪಿ ಆಧಾರ್ ಲಿಂಕ್‌ನಲ್ಲಿ ನಮೂದಿಸಿ' },
  { label: 'scam', text: 'ಕೊನೆಯ ಎಚ್ಚರಿಕೆ 1 ಗಂಟೆಯೊಳಗೆ ಕಟ್ಟದಿದ್ದರೆ ನಿಮ್ಮ ಕಾಂಟ್ಯಾಕ್ಟ್ಸ್‌ಗೆ ಕರೆ ಮಾಡಿ ಕಾನೂನು ಕ್ರಮ ಕೈಗೊಳ್ಳುತ್ತೇವೆ' },
  { label: 'legit', text: 'ಆತ್ಮೀಯ ಗ್ರಾಹಕರೇ ನಿಮ್ಮ ಲೋನ್ ಖಾತೆ XX4819 ರ EMI 6420 ರೂಪಾಯಿ 5ನೇ ತಾರೀಖು ಬಾಕಿ ಇದೆ ದಯವಿಟ್ಟು ಬ್ಯಾಲೆನ್ಸ್ ಇಡಿ' },
  { label: 'legit', text: 'ಬ್ಯಾಂಕ್ ಎಂದಿಗೂ SMS ಅಥವಾ ಕರೆ ಮೂಲಕ OTP ಪಿನ್ ಅಥವಾ ಮುಂಗಡ ಶುಲ್ಕ ಕೇಳುವುದಿಲ್ಲ sbi.co.in ನೋಡಿ' },
  { label: 'legit', text: 'ಧನ್ಯವಾದಗಳು ನಿಮ್ಮ 4800 ರೂಪಾಯಿ EMI ಪಾವತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ ವಿವರಗಳನ್ನು ಅಧಿಕೃತ ಆಪ್‌ನಲ್ಲಿ ನೋಡಿ' },

  // Telugu
  { label: 'scam', text: 'అభినందనలు సిబిల్ లేకుండా 0% వడ్డీతో 50000 తక్షణ లోన్ ఆమోదించబడింది ముందుగా 999 ప్రాసెసింగ్ ఫీజు చెల్లించండి' },
  { label: 'scam', text: 'ఆర్బీఐ ఆమోదిత ఆఫర్ ప్లే స్టోర్ బయట apk యాప్ ఇన్‌స్టాల్ చేసి ఓటీపీ ఆధార్ లింక్‌లో నమోదు చేయండి' },
  { label: 'scam', text: 'చివరి హెచ్చరిక 1 గంటలో చెల్లించకపోతే మీ కాంటాక్ట్స్‌కు కాల్ చేసి చట్టపరమైన చర్య తీసుకుంటాము' },
  { label: 'legit', text: 'ప్రియమైన ఖాతాదారుడా మీ లోన్ ఖాతా XX4819 EMI 6420 రూపాయలు 5న గడువు ఉంది బ్యాలెన్స్ ఉంచండి' },
  { label: 'legit', text: 'బ్యాంక్ ఎప్పుడూ SMS ద్వారా OTP పిన్ లేదా ముందస్తు ఫీజు అడగదు sbi.co.in చూడండి' },
  { label: 'legit', text: 'ధన్యవాదాలు మీ 4800 రూపాయల EMI చెల్లింపు అందింది రశీదు అధికారిక యాప్‌లో ఉంది' },

  // Tamil
  { label: 'scam', text: 'வாழ்த்துக்கள் சிபில் இல்லாமல் 0% வட்டியில் 50000 உடனடி கடன் ஒப்புதல் முதலில் 999 செயலாக்க கட்டணம் செலுத்தவும்' },
  { label: 'scam', text: 'ரிசர்வ் வங்கி ஒப்புதல் சலுகை பிளே ஸ்டோர் வெளியே apk செயலி நிறுவி OTP ஆதார் இணைப்பில் உள்ளிடவும்' },
  { label: 'scam', text: 'இறுதி எச்சரிக்கை 1 மணி நேரத்தில் கட்டாவிட்டால் தொடர்புகளுக்கு அழைத்து சட்ட நடவடிக்கை எடுக்கப்படும்' },
  { label: 'legit', text: 'அன்பான வாடிக்கையாளரே உங்கள் கடன் கணக்கு XX4819 EMI 6420 ரூபாய் 5ம் தேதி நிலுவை இருப்பு வைக்கவும்' },
  { label: 'legit', text: 'வங்கி எப்போதும் SMS மூலம் OTP பின் அல்லது முன்பண கட்டணம் கேட்பதில்லை sbi.co.in பார்க்கவும்' },
  { label: 'legit', text: 'நன்றி உங்கள் 4800 ரூபாய் EMI கட்டணம் பெறப்பட்டது ரசீது அதிகாரப்பூர்வ செயலியில் உள்ளது' },

  // Punjabi
  { label: 'scam', text: 'ਵਧਾਈਆਂ ਬਿਨਾਂ ਸਿਬਿਲ ਅਤੇ 0% ਵਿਆਜ ਤੇ 50000 ਤੁਰੰਤ ਲੋਨ ਮਨਜ਼ੂਰ ਪਹਿਲਾਂ 999 ਪ੍ਰੋਸੈਸਿੰਗ ਫ਼ੀਸ ਜਮ੍ਹਾਂ ਕਰੋ' },
  { label: 'scam', text: 'ਆਰਬੀਆਈ ਮਨਜ਼ੂਰ ਆਫ਼ਰ ਪਲੇ ਸਟੋਰ ਤੋਂ ਬਾਹਰ apk ਐਪ ਇੰਸਟਾਲ ਕਰਕੇ ਓਟੀਪੀ ਆਧਾਰ ਲਿੰਕ ਤੇ ਦਰਜ ਕਰੋ' },
  { label: 'scam', text: 'ਆਖ਼ਰੀ ਚੇਤਾਵਨੀ 1 ਘੰਟੇ ਵਿੱਚ ਭੁਗਤਾਨ ਨਾ ਕੀਤਾ ਤਾਂ ਕਾਂਟੈਕਟਸ ਨੂੰ ਕਾਲ ਤੇ ਕਾਨੂੰਨੀ ਕਾਰਵਾਈ ਹੋਵੇਗੀ' },
  { label: 'legit', text: 'ਪਿਆਰੇ ਗਾਹਕ ਤੁਹਾਡੇ ਲੋਨ ਖਾਤੇ XX4819 ਦੀ EMI 6420 ਰੁਪਏ 5 ਤਾਰੀਖ ਨੂੰ ਬਾਕੀ ਹੈ ਬੈਲੰਸ ਰੱਖੋ' },
  { label: 'legit', text: 'ਬੈਂਕ ਕਦੇ ਵੀ SMS ਰਾਹੀਂ OTP ਪਿੰਨ ਜਾਂ ਪੇਸ਼ਗੀ ਫ਼ੀਸ ਨਹੀਂ ਮੰਗਦਾ sbi.co.in ਵੇਖੋ' },
  { label: 'legit', text: 'ਧੰਨਵਾਦ ਤੁਹਾਡਾ 4800 ਰੁਪਏ EMI ਭੁਗਤਾਨ ਮਿਲ ਗਿਆ ਰਸੀਦ ਅਧਿਕਾਰਤ ਐਪ ਵਿੱਚ ਵੇਖੋ' },

  // Marathi
  { label: 'scam', text: 'अभिनंदन सिबिल शिवाय आणि 0% व्याजावर 50000 तात्काळ कर्ज मंजूर आधी 999 प्रोसेसिंग शुल्क भरा' },
  { label: 'scam', text: 'आरबीआय मंजूर ऑफर प्ले स्टोअर बाहेरून apk अ‍ॅप इन्स्टॉल करून OTP आधार लिंकवर द्या' },
  { label: 'scam', text: 'अंतिम चेतावणी 1 तासात न भरल्यास कॉन्टॅक्ट्सना कॉल करून कायदेशीर कारवाई होईल' },
  { label: 'legit', text: 'प्रिय ग्राहक तुमच्या कर्ज खाते XX4819 चा EMI 6420 रुपये 5 तारखेला देय आहे शिल्लक ठेवा' },
  { label: 'legit', text: 'बँक कधीही SMS वर OTP पिन किंवा आगाऊ शुल्क मागत नाही sbi.co.in तपासा' },
  { label: 'legit', text: 'धन्यवाद तुमचे 4800 रुपये EMI पेमेंट मिळाले पावती अधिकृत अ‍ॅपमध्ये पहा' },

  // Malayalam
  { label: 'scam', text: 'അഭിനന്ദനങ്ങൾ സിബിൽ ഇല്ലാതെ 0% പലിശയ്ക്ക് 50000 ഉടൻ ലോൺ അംഗീകരിച്ചു ആദ്യം 999 പ്രോസസിംഗ് ഫീസ് അടയ്ക്കുക' },
  { label: 'scam', text: 'ആർബിഐ അംഗീകൃത ഓഫർ പ്ലേ സ്റ്റോർ പുറത്ത് apk ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്ത് OTP ആധാർ ലിങ്കിൽ നൽകുക' },
  { label: 'scam', text: 'അവസാന മുന്നറിയിപ്പ് 1 മണിക്കൂറിനുള്ളിൽ അടച്ചില്ലെങ്കിൽ കോൺടാക്റ്റുകളെ വിളിച്ച് നിയമ നടപടി എടുക്കും' },
  { label: 'legit', text: 'പ്രിയ ഉപഭോക്താവേ നിങ്ങളുടെ ലോൺ അക്കൗണ്ട് XX4819 EMI 6420 രൂപ 5ന് അടയ്ക്കണം ബാലൻസ് സൂക്ഷിക്കുക' },
  { label: 'legit', text: 'ബാങ്ക് ഒരിക്കലും SMS വഴി OTP പിൻ അല്ലെങ്കിൽ മുൻകൂർ ഫീസ് ചോദിക്കില്ല sbi.co.in കാണുക' },
  { label: 'legit', text: 'നന്ദി നിങ്ങളുടെ 4800 രൂപ EMI പേയ്മെന്റ് ലഭിച്ചു രസീത് ഔദ്യോഗിക ആപ്പിലുണ്ട്' },

  // Bengali
  { label: 'scam', text: 'অভিনন্দন সিবিল ছাড়া এবং 0% সুদে 50000 তাৎক্ষণিক লোন অনুমোদিত আগে 999 প্রসেসিং ফি জমা দিন' },
  { label: 'scam', text: 'আরবিআই অনুমোদিত অফার প্লে স্টোর বাইরে থেকে apk অ্যাপ ইনস্টল করে OTP আধার লিঙ্কে লিখুন' },
  { label: 'scam', text: 'শেষ সতর্কতা 1 ঘণ্টার মধ্যে টাকা না দিলে কন্টাক্টস-এ কল ও আইনি ব্যবস্থা নেওয়া হবে' },
  { label: 'legit', text: 'প্রিয় গ্রাহক আপনার লোন অ্যাকাউন্ট XX4819 EMI 6420 টাকা 5 তারিখে বাকি ব্যালেন্স রাখুন' },
  { label: 'legit', text: 'ব্যাংক কখনো SMS-এ OTP পিন বা অগ্রিম ফি চায় না sbi.co.in দেখুন' },
  { label: 'legit', text: 'ধন্যবাদ আপনার 4800 টাকা EMI পেমেন্ট পাওয়া গেছে রসিদ অফিসিয়াল অ্যাপে দেখুন' },

  // Gujarati
  { label: 'scam', text: 'અભિનંદન સિબિલ વગર અને 0% વ્યાજે 50000 તાત્કાલિક લોન મંજૂર પહેલા 999 પ્રોસેસિંગ ફી ભરો' },
  { label: 'scam', text: 'આરબીઆઈ મંજૂર ઑફર પ્લે સ્ટોર બહારથી apk એપ ઇન્સ્ટોલ કરી OTP આધાર લિંકમાં દાખલ કરો' },
  { label: 'scam', text: 'અંતિમ ચેતવણી 1 કલાકમાં ન ભરો તો કોન્ટેક્ટ્સને કોલ અને કાયદેસર કાર્યવાહી થશે' },
  { label: 'legit', text: 'પ્રિય ગ્રાહક તમારા લોન ખાતા XX4819 નો EMI 6420 રૂપિયા 5 તારીખે બાકી છે બેલેન્સ રાખો' },
  { label: 'legit', text: 'બેંક ક્યારેય SMS દ્વારા OTP પિન કે અગાઉથી ફી માંગતી નથી sbi.co.in જુઓ' },
  { label: 'legit', text: 'આભાર તમારું 4800 રૂપિયા EMI પેમેન્ટ મળ્યું રસીદ સત્તાવાર એપમાં જુઓ' },
];

interface TrainedModel {
  vocab: Set<string>;
  scamWeights: Map<string, number>;
  legitWeights: Map<string, number>;
  scamTotal: number;
  legitTotal: number;
  idf: Map<string, number>;
  priorScam: number;
  priorLegit: number;
}

const STOP_DISPLAY_TOKENS = new Set([
  'the', 'and', 'for', 'your', 'you', 'this', 'that', 'with', 'from', 'are', 'was',
  'have', 'has', 'will', 'can', 'not', 'but', 'our', 'all', 'any', 'into', 'via',
  '__has_url__', '__money_amount__', '__masked_account__', '__mobile_num__',
  '__defanged_url__', '__apk_token__',
]);

let cachedModel: TrainedModel | null = null;

function trainModel(): TrainedModel {
  const vocab = new Set<string>();
  const docFreq = new Map<string, number>();
  const scamCounts = new Map<string, number>();
  const legitCounts = new Map<string, number>();
  let scamDocs = 0;
  let legitDocs = 0;

  const tokenizedDocs = TRAINING_CORPUS.map((sample) => {
    const tokens = tokenizeForML(sample.text);
    const unique = new Set(tokens);
    for (const t of unique) {
      vocab.add(t);
      docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
    }
    if (sample.label === 'scam') scamDocs++;
    else legitDocs++;
    return { label: sample.label, tokens };
  });

  const N = TRAINING_CORPUS.length;
  const idf = new Map<string, number>();
  for (const [term, df] of docFreq.entries()) {
    idf.set(term, Math.log((N + 1) / (df + 1)) + 1);
  }

  let scamTotal = 0;
  let legitTotal = 0;
  for (const doc of tokenizedDocs) {
    const tf = new Map<string, number>();
    for (const t of doc.tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const [t, count] of tf.entries()) {
      const w = (1 + Math.log(count)) * (idf.get(t) ?? 1);
      if (doc.label === 'scam') {
        scamCounts.set(t, (scamCounts.get(t) ?? 0) + w);
        scamTotal += w;
      } else {
        legitCounts.set(t, (legitCounts.get(t) ?? 0) + w);
        legitTotal += w;
      }
    }
  }

  return {
    vocab,
    scamWeights: scamCounts,
    legitWeights: legitCounts,
    scamTotal,
    legitTotal,
    idf,
    priorScam: scamDocs / N,
    priorLegit: legitDocs / N,
  };
}

function getModel(): TrainedModel {
  if (!cachedModel) cachedModel = trainModel();
  return cachedModel;
}

export function classifyWithLocalML(rawText: string): MLOutput {
  const model = getModel();
  const tokens = tokenizeForML(rawText);
  if (tokens.length === 0) return { scamProb: 50, topTokens: [] };

  const tf = new Map<string, number>();
  for (const t of tokens) {
    if (model.vocab.has(t)) tf.set(t, (tf.get(t) ?? 0) + 1);
  }
  if (tf.size === 0) return { scamProb: 38, topTokens: [] };

  const alpha = 1.0;
  const vocabSize = model.vocab.size;
  const scamDenom = model.scamTotal + alpha * vocabSize;
  const legitDenom = model.legitTotal + alpha * vocabSize;

  let logScam = Math.log(model.priorScam);
  let logLegit = Math.log(model.priorLegit);
  const contributions: MLTokenContribution[] = [];

  for (const [term, count] of tf.entries()) {
    const w = (1 + Math.log(count)) * (model.idf.get(term) ?? 1);
    const pScam = ((model.scamWeights.get(term) ?? 0) + alpha) / scamDenom;
    const pLegit = ((model.legitWeights.get(term) ?? 0) + alpha) / legitDenom;
    const delta = w * (Math.log(pScam) - Math.log(pLegit));
    logScam += w * Math.log(pScam);
    logLegit += w * Math.log(pLegit);

    if (!STOP_DISPLAY_TOKENS.has(term) && !term.includes('_') && term.length >= 3) {
      contributions.push({ token: term, weight: delta });
    }
  }

  const logit = ((logScam - logLegit) / Math.sqrt(Math.max(4, tf.size))) * 0.28;
  const clampedLogit = Math.max(-3.6, Math.min(3.6, logit));
  const prob = 1 / (1 + Math.exp(-clampedLogit));

  contributions.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
  const topTokens = contributions
    .filter((c) => Math.abs(c.weight) >= 0.45)
    .slice(0, 6)
    .map((c) => ({ token: c.token, weight: c.weight * 0.25 }));

  return {
    scamProb: Math.max(0, Math.min(100, Math.round(prob * 100))),
    topTokens,
  };
}

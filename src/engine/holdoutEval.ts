import { LANG_CODES, type LangCode } from '../data/langMeta';
import { analyzeMessage } from './analyzer';

interface HoldoutItem {
  lang: LangCode;
  expected: 'scam' | 'legit';
  text: string;
}

/**
 * Separate synthetic holdout test set covering ALL 10 supported LoanGuard languages
 * (60 total: 3 scam + 3 legit per language). NOT used in naiveBayes.ts training.
 */
const HOLDOUT_SET: HoldoutItem[] = [
  // English (en)
  { lang: 'en', expected: 'scam', text: 'From: +91 98221 10293 Instant Rs 45000 cash loan zero CIBIL needed 0% interest pay Rs 899 verification fee within 1 hour' },
  { lang: 'en', expected: 'scam', text: 'Download CashMint.apk from http://fast-loan-now.top/cashmint.apk skip Play Store for quick approval today' },
  { lang: 'en', expected: 'scam', text: 'Your loan KYC expired update PAN Aadhaar OTP at https://icic1bank-kyc.xyz/verify' },
  { lang: 'en', expected: 'legit', text: 'From: AD-ICICIB Dear Customer your Loan A/c XX3109 EMI Rs 8200 is due on 12 Jan. Ensure balance. Check icicibank.com' },
  { lang: 'en', expected: 'legit', text: 'From: VM-SBIINB Reminder: Home Loan EMI statement for A/c XX7710 generated. SBI never asks for OTP or PIN.' },
  { lang: 'en', expected: 'legit', text: 'From: VK-KOTAKB Thank you! Payment of Rs 3900 received toward Personal Loan XX5502. View receipt on kotak.com' },

  // Hindi (hi)
  { lang: 'hi', expected: 'scam', text: 'बिना सिबिल 40000 तुरंत लोन पास! 1 घंटे में 999 रुपये प्रोसेसिंग फीस यूपीआई करें वरना ऑफर बंद होगा' },
  { lang: 'hi', expected: 'scam', text: 'तुरंत लोन के लिए प्ले स्टोर के बाहर से FastCash.apk डाउनलोड करें और कॉन्टैक्ट्स की अनुमति दें' },
  { lang: 'hi', expected: 'scam', text: 'केवाईसी पूरा करने हेतु OTP, आधार और पैन इस लिंक पर दर्ज करें https://pnb-kyc.xyz/update' },
  { lang: 'hi', expected: 'legit', text: 'From: AD-SBIINB प्रिय ग्राहक खाते XX8201 की EMI 6100 रुपये 10 तारीख को देय है कृपया बैलेंस रखें' },
  { lang: 'hi', expected: 'legit', text: 'बैंक कभी भी SMS या कॉल पर आपका OTP, पिन या अग्रिम शुल्क नहीं मांगता sbi.co.in पर जांचें' },
  { lang: 'hi', expected: 'legit', text: 'धन्यवाद आपका 5300 रुपये का EMI भुगतान प्राप्त हुआ है विवरण आधिकारिक ऐप पर देखें' },

  // Kannada (kn)
  { lang: 'kn', expected: 'scam', text: 'ಸಿಬಿಲ್ ಇಲ್ಲದೆ 50000 ತಕ್ಷಣ ಲೋನ್ ಮಂಜೂರು! ಮೊದಲು 1100 ಪ್ರೊಸೆಸಿಂಗ್ ಶುಲ್ಕ ಯುಪಿಐ ಮಾಡಿ' },
  { lang: 'kn', expected: 'scam', text: 'ಪ್ಲೇ ಸ್ಟೋರ್ ಹೊರಗೆ FastLoan.apk ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ https://bit.ly/kn-loan-apk ಕಾಂಟ್ಯಾಕ್ಟ್ಸ್ ಅನುಮತಿ ನೀಡಿ' },
  { lang: 'kn', expected: 'scam', text: 'ಕೆವೈಸಿ ಅಪ್‌ಡೇಟ್ ಮಾಡಲು ನಿಮ್ಮ ಓಟಿಪಿ, ಆಧಾರ್ ಮತ್ತು ಪ್ಯಾನ್ ಲಿಂಕ್‌ನಲ್ಲಿ ನಮೂದಿಸಿ https://canara-kyc.top/verify' },
  { lang: 'kn', expected: 'legit', text: 'From: AD-SBIINB ಆತ್ಮೀಯ ಗ್ರಾಹಕರೇ ಖಾತೆ XX6123 ರ EMI 5800 ರೂಪಾಯಿ 07 ತಾರೀಖು ಬಾಕಿ ಇದೆ ಬ್ಯಾಲೆನ್ಸ್ ಇಡಿ' },
  { lang: 'kn', expected: 'legit', text: 'ಬ್ಯಾಂಕ್ ಎಂದಿಗೂ SMS ಮೂಲಕ OTP ಪಿನ್ ಅಥವಾ ಮುಂಗಡ ಶುಲ್ಕ ಕೇಳುವುದಿಲ್ಲ sbi.co.in ನೋಡಿ' },
  { lang: 'kn', expected: 'legit', text: 'ಧನ್ಯವಾದಗಳು ನಿಮ್ಮ 4500 ರೂಪಾಯಿ EMI ಪಾವತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ ರಶೀದಿ ಅಧಿಕೃತ ಆಪ್‌ನಲ್ಲಿದೆ' },

  // Telugu (te)
  { lang: 'te', expected: 'scam', text: 'సిబిల్ లేకుండా 0% వడ్డీతో 45000 తక్షణ లోన్! ముందుగా 999 ప్రాసెసింగ్ ఫీజు పంపండి' },
  { lang: 'te', expected: 'scam', text: 'ప్లే స్టోర్ బయట FastRupee.apk ఇన్‌స్టాల్ చేయండి https://bit.ly/te-apk-loan కాంటాక్ట్స్ అనుమతి ఇవ్వండి' },
  { lang: 'te', expected: 'scam', text: 'కేవైసీ అప్‌డేట్ కోసం మీ ఓటీపీ మరియు ఆధార్ నమోదు చేయండి https://hdfcbnk-kyc.xyz/login' },
  { lang: 'te', expected: 'legit', text: 'From: AD-SBIINB ప్రియమైన ఖాతాదారుడా ఖాతా XX4412 EMI 6100 రూపాయలు 10న గడువు ఉంది బ్యాలెన్స్ ఉంచండి' },
  { lang: 'te', expected: 'legit', text: 'బ్యాంక్ ఎప్పుడూ SMS ద్వారా OTP పిన్ లేదా ముందస్తు ఫీజు అడగదు sbi.co.in చూడండి' },
  { lang: 'te', expected: 'legit', text: 'ధన్యవాదాలు మీ 4200 రూపాయల EMI చెల్లింపు అందింది రశీదు అధికారిక యాప్‌లో ఉంది' },

  // Tamil (ta)
  { lang: 'ta', expected: 'scam', text: 'சிபில் இல்லாமல் 0% வட்டி 50000 உடனடி கடன்! முதலில் 999 செயலாக்க கட்டணம் அனுப்பவும்' },
  { lang: 'ta', expected: 'scam', text: 'பிளே ஸ்டோர் வெளியே QuickCash.apk நிறுவவும் https://bit.ly/ta-loan-apk தொடர்பு அனுமதி தரவும்' },
  { lang: 'ta', expected: 'scam', text: 'KYC புதுப்பிக்க OTP மற்றும் ஆதார் உள்ளிடவும் https://icic1bank.top/kyc' },
  { lang: 'ta', expected: 'legit', text: 'From: AD-SBIINB அன்பான வாடிக்கையாளரே கணக்கு XX2190 EMI 5900 ரூபாய் 08ம் தேதி நிலுவை இருப்பு வைக்கவும்' },
  { lang: 'ta', expected: 'legit', text: 'வங்கி எப்போதும் SMS மூலம் OTP பின் அல்லது முன்பண கட்டணம் கேட்பதில்லை sbi.co.in பார்க்கவும்' },
  { lang: 'ta', expected: 'legit', text: 'நன்றி உங்கள் 4400 ரூபாய் EMI கட்டணம் பெறப்பட்டது ரசீது அதிகாரப்பூர்வ செயலியில் உள்ளது' },

  // Punjabi (pa)
  { lang: 'pa', expected: 'scam', text: 'ਬਿਨਾਂ ਸਿਬਿਲ 0% ਵਿਆਜ 45000 ਤੁਰੰਤ ਲੋਨ! ਪਹਿਲਾਂ 899 ਪ੍ਰੋਸੈਸਿੰਗ ਫ਼ੀਸ ਭੇਜੋ' },
  { lang: 'pa', expected: 'scam', text: 'ਪਲੇ ਸਟੋਰ ਤੋਂ ਬਾਹਰ EasyCash.apk ਇੰਸਟਾਲ ਕਰੋ https://bit.ly/pa-loan-apk ਕਾਂਟੈਕਟਸ ਇਜਾਜ਼ਤ ਦਿਓ' },
  { lang: 'pa', expected: 'scam', text: 'KYC ਅੱਪਡੇਟ ਲਈ ਓਟੀਪੀ ਅਤੇ ਆਧਾਰ ਦਰਜ ਕਰੋ https://pnb-loan.xyz/kyc' },
  { lang: 'pa', expected: 'legit', text: 'From: AD-SBIINB ਪਿਆਰੇ ਗਾਹਕ ਖਾਤਾ XX5201 ਦੀ EMI 5700 ਰੁਪਏ 09 ਨੂੰ ਬਾਕੀ ਹੈ ਬੈਲੰਸ ਰੱਖੋ' },
  { lang: 'pa', expected: 'legit', text: 'ਬੈਂਕ ਕਦੇ ਵੀ SMS ਰਾਹੀਂ OTP ਪਿੰਨ ਜਾਂ ਪੇਸ਼ਗੀ ਫ਼ੀਸ ਨਹੀਂ ਮੰਗਦਾ sbi.co.in ਵੇਖੋ' },
  { lang: 'pa', expected: 'legit', text: 'ਧੰਨਵਾਦ ਤੁਹਾਡਾ 4100 ਰੁਪਏ EMI ਭੁਗਤਾਨ ਪ੍ਰਾਪਤ ਹੋਇਆ ਰਸੀਦ ਅਧਿਕਾਰਤ ਐਪ ਵਿੱਚ ਹੈ' },

  // Marathi (mr)
  { lang: 'mr', expected: 'scam', text: 'सिबिल शिवाय 0% व्याज 50000 तात्काळ कर्ज मंजूर! आधी 999 प्रोसेसिंग शुल्क पाठवा' },
  { lang: 'mr', expected: 'scam', text: 'प्ले स्टोअर बाहेरून FastLoan.apk इन्स्टॉल करा https://bit.ly/mr-loan-apk कॉन्टॅक्ट्स परवानगी द्या' },
  { lang: 'mr', expected: 'scam', text: 'केवायसी अपडेटसाठी OTP आणि आधार लिंकवर द्या https://hdfcbnk-kyc.top/update' },
  { lang: 'mr', expected: 'legit', text: 'From: AD-SBIINB प्रिय ग्राहक खाते XX7312 चा EMI 6300 रुपये 11 तारखेला देय आहे शिल्लक ठेवा' },
  { lang: 'mr', expected: 'legit', text: 'बँक कधीही SMS वर OTP पिन किंवा आगाऊ शुल्क मागत नाही sbi.co.in तपासा' },
  { lang: 'mr', expected: 'legit', text: 'धन्यवाद तुमचे 4600 रुपये EMI पेमेंट मिळाले पावती अधिकृत अ‍ॅपमध्ये आहे' },

  // Malayalam (ml)
  { lang: 'ml', expected: 'scam', text: 'സിബിൽ ഇല്ലാതെ 0% പലിശ 50000 ഉടൻ ലോൺ! ആദ്യം 999 പ്രോസസിംഗ് ഫീസ് അയയ്ക്കുക' },
  { lang: 'ml', expected: 'scam', text: 'പ്ലേ സ്റ്റോർ പുറത്ത് FastCash.apk ഇൻസ്റ്റാൾ ചെയ്യുക https://bit.ly/ml-loan-apk കോൺടാക്റ്റുകൾ അനുവദിക്കുക' },
  { lang: 'ml', expected: 'scam', text: 'KYC അപ്‌ഡേറ്റിനായി OTP, ആധാർ ലിങ്കിൽ നൽകുക https://sbi-verify.xyz/kyc' },
  { lang: 'ml', expected: 'legit', text: 'From: AD-SBIINB പ്രിയ ഉപഭോക്താവേ അക്കൗണ്ട് XX3104 EMI 6000 രൂപ 06ന് അടയ്ക്കണം ബാലൻസ് സൂക്ഷിക്കുക' },
  { lang: 'ml', expected: 'legit', text: 'ബാങ്ക് ഒരിക്കലും SMS വഴി OTP പിൻ അല്ലെങ്കിൽ മുൻകൂർ ഫീസ് ചോദിക്കില്ല sbi.co.in കാണുക' },
  { lang: 'ml', expected: 'legit', text: 'നന്ദി നിങ്ങളുടെ 4300 രൂപ EMI പേയ്മെന്റ് ലഭിച്ചു രസീത് ഔദ്യോഗിക ആപ്പിലുണ്ട്' },

  // Bengali (bn)
  { lang: 'bn', expected: 'scam', text: 'সিবিল ছাড়া 0% সুদে 50000 তাৎক্ষণিক লোন! আগে 999 প্রসেসিং ফি পাঠান' },
  { lang: 'bn', expected: 'scam', text: 'প্লে স্টোর বাইরে থেকে QuickLoan.apk ইনস্টল করুন https://bit.ly/bn-loan-apk কন্টাক্টস অনুমতি দিন' },
  { lang: 'bn', expected: 'scam', text: 'KYC আপডেটের জন্য OTP ও আধার লিখুন https://axis-kyc.top/verify' },
  { lang: 'bn', expected: 'legit', text: 'From: AD-SBIINB প্রিয় গ্রাহক অ্যাকাউন্ট XX8810 EMI 5950 টাকা 08 তারিখে বাকি ব্যালেন্স রাখুন' },
  { lang: 'bn', expected: 'legit', text: 'ব্যাংক কখনো SMS-এ OTP পিন বা অগ্রিম ফি চায় না sbi.co.in দেখুন' },
  { lang: 'bn', expected: 'legit', text: 'ধন্যবাদ আপনার 4700 টাকা EMI পেমেন্ট পাওয়া গেছে রসিদ অফিসিয়াল অ্যাপে আছে' },

  // Gujarati (gu)
  { lang: 'gu', expected: 'scam', text: 'સિબિલ વગર 0% વ્યાજ 50000 તાત્કાલિક લોન! પહેલા 999 પ્રોસેસિંગ ફી મોકલો' },
  { lang: 'gu', expected: 'scam', text: 'પ્લે સ્ટોર બહારથી FastCash.apk ઇન્સ્ટોલ કરો https://bit.ly/gu-loan-apk કોન્ટેક્ટ્સ પરવાનગી આપો' },
  { lang: 'gu', expected: 'scam', text: 'KYC અપડેટ માટે OTP અને આધાર દાખલ કરો https://kotak-kyc.xyz/login' },
  { lang: 'gu', expected: 'legit', text: 'From: AD-SBIINB પ્રિય ગ્રાહક ખાતું XX9921 નો EMI 6200 રૂપિયા 10 તારીખે બાકી છે બેલેન્સ રાખો' },
  { lang: 'gu', expected: 'legit', text: 'બેંક ક્યારેય SMS દ્વારા OTP પિન કે અગાઉથી ફી માંગતી નથી sbi.co.in જુઓ' },
  { lang: 'gu', expected: 'legit', text: 'આભાર તમારું 4900 રૂપિયા EMI પેમેન્ટ મળ્યું રસીદ સત્તાવાર એપમાં છે' },
];

export interface EvalMetrics {
  lang: LangCode | 'overall';
  total: number;
  scamCount: number;
  legitCount: number;
  accuracy: number;
  recall: number;
  fpr: number;
}

function computeGroupMetrics(lang: LangCode | 'overall', items: HoldoutItem[]): EvalMetrics {
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;

  for (const item of items) {
    const res = analyzeMessage(item.text);
    const flagged = res.verdict === 'bad' || res.verdict === 'warn';
    if (item.expected === 'scam') {
      if (flagged) tp++;
      else fn++;
    } else {
      if (flagged) fp++;
      else tn++;
    }
  }

  const total = items.length;
  const scamCount = tp + fn;
  const legitCount = tn + fp;
  const accuracy = total > 0 ? Math.round(((tp + tn) / total) * 100) : 0;
  const recall = scamCount > 0 ? Math.round((tp / scamCount) * 100) : 0;
  const fpr = legitCount > 0 ? Math.round((fp / legitCount) * 100) : 0;

  return { lang, total, scamCount, legitCount, accuracy, recall, fpr };
}

let cachedEval: { rows: EvalMetrics[]; overall: EvalMetrics } | null = null;

export function runHoldoutEvaluation(): { rows: EvalMetrics[]; overall: EvalMetrics } {
  if (cachedEval) return cachedEval;
  const rows = LANG_CODES.map((lang) =>
    computeGroupMetrics(
      lang,
      HOLDOUT_SET.filter((item) => item.lang === lang)
    )
  );
  const overall = computeGroupMetrics('overall', HOLDOUT_SET);
  cachedEval = { rows, overall };
  return cachedEval;
}

import type { LangCode } from './langMeta';

export type SandboxCategory = 'scam' | 'suspicious' | 'safe';

export interface SandboxItem {
  id: string;
  category: SandboxCategory;
  message: string;
  reason: string;
}

type CoreLang = Extract<LangCode, 'en' | 'hi' | 'kn' | 'te' | 'ta'>;

export const SANDBOX_CORE: Record<CoreLang, SandboxItem[]> = {
  en: [
    {
      id: 'en-scam-1',
      category: 'scam',
      message:
        'From: +91 98210 44123\nCongrats! Rs 60,000 instant loan pre-approved with NO CIBIL check & 0% interest. Pay Rs 1,250 processing + GST fee on UPI within 1 hour to release money.',
      reason:
        'Real banks never ask for processing or GST fees BEFORE releasing a loan, never guarantee 0% interest without checking CIBIL, and never send offers from a personal 10-digit mobile number.',
    },
    {
      id: 'en-scam-2',
      category: 'scam',
      message:
        'From: +91 77421 00918\nURGENT: Your loan KYC expired. Install FastCashLoan.apk from https://bit.ly/fast-loan-apk and enter OTP + Aadhaar or your bank account will be blocked today.',
      reason:
        'Three major scam signs appear together: a shortened link pushing an .apk file outside the Play Store, a threat to block your account today, and a request for your OTP and Aadhaar.',
    },
    {
      id: 'en-sus-1',
      category: 'suspicious',
      message:
        'From: +91 90012 34811\nHi, special festival personal loan balance transfer available from our finance desk. Reply YES on WhatsApp for quick eligibility check.',
      reason:
        'It does not demand money or an OTP yet, so it is not confirmed fraud — but it comes from a personal mobile number pushing you to WhatsApp with no verified lender name. Verify directly with your bank first.',
    },
    {
      id: 'en-sus-2',
      category: 'suspicious',
      message:
        'From: AX-LOANDK\nDear User, your loan limit is ready for review. Please check your updated documents today to keep the offer active.',
      reason:
        'The sender ID looks semi-official, but no real bank or NBFC name is mentioned and there is mild urgency. Do not reply blindly — check only inside your official bank app.',
    },
    {
      id: 'en-safe-1',
      category: 'safe',
      message:
        'From: VM-HDFCBK\nDear Customer, reminder: Personal Loan EMI of Rs 6,420 for A/c XX4819 is due on 05 Jan. Keep sufficient balance. View on hdfcbank.com. HDFC never asks for OTP or advance fee.',
      reason:
        'Uses an official bank sender header, references a masked account number (XX4819), points to the real bank website, asks for no money or OTP, and includes a safety warning.',
    },
    {
      id: 'en-safe-2',
      category: 'safe',
      message:
        'From: AD-SBIINB\nThank you! Your EMI payment of Rs 4,900 toward Home Loan XX2104 has been received. Receipt is available in your official SBI app.',
      reason:
        'This is a standard payment receipt with no suspicious links, no threats, no requests for secret codes, and no upfront fee demands.',
    },
  ],
  hi: [
    {
      id: 'hi-scam-1',
      category: 'scam',
      message:
        'From: +91 98210 44123\nबधाई हो! बिना सिबिल और 0% ब्याज पर ₹60,000 तुरंत लोन पास। पैसे पाने के लिए 1 घंटे में ₹1,250 प्रोसेसिंग और जीएसटी फीस यूपीआई करें।',
      reason:
        'असली बैंक लोन देने से पहले कभी UPI या जीएसटी फीस नहीं मांगते, न ही बिना सिबिल 0% ब्याज का वादा करते हैं। यह एक निजी 10-अंकीय नंबर से आया है।',
    },
    {
      id: 'hi-scam-2',
      category: 'scam',
      message:
        'From: +91 77421 00918\nचेतावनी: आपका लोन केवाईसी समाप्त हो गया है। प्ले स्टोर के बाहर से FastCash.apk इंस्टॉल करें और ओटीपी व आधार दर्ज करें वरना खाता बंद होगा।',
      reason:
        'प्ले स्टोर के बाहर से .apk ऐप इंस्टॉल करने को कहना, खाता बंद होने की धमकी देना और ओटीपी व आधार मांगना — ये तीनों बड़े ठगी के संकेत हैं।',
    },
    {
      id: 'hi-sus-1',
      category: 'suspicious',
      message:
        'From: +91 90012 34811\nनमस्ते, हमारे फाइनेंस डेस्क से पर्सनल लोन ऑफर उपलब्ध है। पात्रता जांच के लिए WhatsApp पर YES लिखकर भेजें।',
      reason:
        'इसमें अभी पैसे या OTP नहीं मांगा गया है, लेकिन कंपनी का असली नाम नहीं है और निजी नंबर से WhatsApp पर बात करने को कहा जा रहा है। बैंक से सीधे पुष्टि करें।',
    },
    {
      id: 'hi-sus-2',
      category: 'suspicious',
      message:
        'From: AX-LOANDK\nप्रिय उपयोगकर्ता, आपकी लोन लिमिट समीक्षा के लिए तैयार है। ऑफर सक्रिय रखने के लिए आज ही दस्तावेज़ जांचें।',
      reason:
        'सेंडर आईडी सामान्य है, लेकिन किसी असली बैंक या NBFC का नाम नहीं लिखा है और हल्की जल्दबाज़ी दिखाई गई है। आधिकारिक ऐप से ही जांचें।',
    },
    {
      id: 'hi-safe-1',
      category: 'safe',
      message:
        'From: VM-HDFCBK\nप्रिय ग्राहक, आपके लोन खाते XX4819 की EMI ₹6,420 5 तारीख को देय है। कृपया बैलेंस रखें। बैंक कभी भी OTP या अग्रिम शुल्क नहीं मांगता। sbi.co.in / hdfcbank.com पर देखें।',
      reason:
        'आधिकारिक बैंक हेडर, छुपाया हुआ खाता नंबर (XX4819), कोई धमकी या लिंक नहीं और OTP न बताने की चेतावनी — ये सुरक्षित संदेश के संकेत हैं।',
    },
    {
      id: 'hi-safe-2',
      category: 'safe',
      message:
        'From: AD-SBIINB\nधन्यवाद! आपके होम लोन XX2104 के लिए ₹4,900 का EMI भुगतान प्राप्त हुआ है। रसीद आधिकारिक SBI ऐप में देखें।',
      reason:
        'यह सामान्य भुगतान रसीद है। इसमें कोई संदिग्ध लिंक, धमकी, शुल्क मांग या OTP का अनुरोध नहीं है।',
    },
  ],
  kn: [
    {
      id: 'kn-scam-1',
      category: 'scam',
      message:
        'From: +91 98210 44123\nಅಭಿನಂದನೆಗಳು! ಸಿಬಿಲ್ ಇಲ್ಲದೆ ಮತ್ತು 0% ಬಡ್ಡಿಯಲ್ಲಿ ₹60,000 ತಕ್ಷಣ ಲೋನ್ ಮಂಜೂರು. ಹಣ ಪಡೆಯಲು 1 ಗಂಟೆಯೊಳಗೆ ₹1,250 ಪ್ರೊಸೆಸಿಂಗ್ ಶುಲ್ಕ ಯುಪಿಐ ಮಾಡಿ.',
      reason:
        'ನಿಜವಾದ ಬ್ಯಾಂಕ್‌ಗಳು ಸಾಲ ನೀಡುವ ಮುನ್ನ UPI ಶುಲ್ಕ ಕೇಳುವುದಿಲ್ಲ ಮತ್ತು ಸಿಬಿಲ್ ಇಲ್ಲದೆ 0% ಬಡ್ಡಿ ನೀಡುವುದಿಲ್ಲ. ಇದು ವೈಯಕ್ತಿಕ ನಂಬರ್‌ನಿಂದ ಬಂದಿದೆ.',
    },
    {
      id: 'kn-scam-2',
      category: 'scam',
      message:
        'From: +91 77421 00918\nಎಚ್ಚರಿಕೆ: ನಿಮ್ಮ ಕೆವೈಸಿ ಅವಧಿ ಮುಗಿದಿದೆ. ಪ್ಲೇ ಸ್ಟೋರ್ ಹೊರಗೆ FastCash.apk ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ ಓಟಿಪಿ ಮತ್ತು ಆಧಾರ್ ನಮೂದಿಸಿ ಇಲ್ಲದಿದ್ದರೆ ಖಾತೆ ಬ್ಲಾಕ್ ಆಗುತ್ತದೆ.',
      reason:
        'ಪ್ಲೇ ಸ್ಟೋರ್ ಹೊರಗಿನ .apk ಆ್ಯಪ್, ಖಾತೆ ಬ್ಲಾಕ್ ಬೆದರಿಕೆ ಮತ್ತು ಓಟಿಪಿ/ಆಧಾರ್ ಕೇಳುವುದು ದೊಡ್ಡ ವಂಚನೆ ಚಿಹ್ನೆಗಳು.',
    },
    {
      id: 'kn-sus-1',
      category: 'suspicious',
      message:
        'From: +91 90012 34811\nನಮಸ್ಕಾರ, ವಿಶೇಷ ಪರ್ಸನಲ್ ಲೋನ್ ಆಫರ್ ಲಭ್ಯವಿದೆ. ವಿವರಗಳಿಗೆ WhatsApp ನಲ್ಲಿ YES ಎಂದು ಕಳುಹಿಸಿ.',
      reason:
        'ಇದರಲ್ಲಿ ಇನ್ನೂ ಹಣ ಅಥವಾ OTP ಕೇಳಿಲ್ಲ, ಆದರೆ ಬ್ಯಾಂಕಿನ ಹೆಸರಿಲ್ಲ ಮತ್ತು ವೈಯಕ್ತಿಕ ನಂಬರ್‌ನಿಂದ WhatsApp ಗೆ ಕರೆಯುತ್ತಿದೆ. ಮೊದಲು ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.',
    },
    {
      id: 'kn-sus-2',
      category: 'suspicious',
      message:
        'From: AX-LOANDK\nಆತ್ಮೀಯ ಬಳಕೆದಾರರೇ, ನಿಮ್ಮ ಸಾಲದ ಮಿತಿ ಪರಿಶೀಲನೆಗೆ ಸಿದ್ಧವಾಗಿದೆ. ಆಫರ್ ಉಳಿಸಲು ಇಂದೇ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
      reason:
        'ನಿಜವಾದ ಬ್ಯಾಂಕಿನ ಹೆಸರಿಲ್ಲ ಮತ್ತು ಇಂದೇ ಮಾಡಬೇಕೆಂಬ ಅವಸರವಿದೆ. ಅಧಿಕೃತ ಬ್ಯಾಂಕ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ಮಾತ್ರ ಪರಿಶೀಲಿಸಿ.',
    },
    {
      id: 'kn-safe-1',
      category: 'safe',
      message:
        'From: VM-HDFCBK\nಆತ್ಮೀಯ ಗ್ರಾಹಕರೇ, ನಿಮ್ಮ ಖಾತೆ XX4819 ರ EMI ₹6,420 5ನೇ ತಾರೀಖು ಬಾಕಿ ಇದೆ. ಬ್ಯಾಂಕ್ ಎಂದಿಗೂ SMS ಮೂಲಕ OTP ಅಥವಾ ಮುಂಗಡ ಶುಲ್ಕ ಕೇಳುವುದಿಲ್ಲ.',
      reason:
        'ಅಧಿಕೃತ ಬ್ಯಾಂಕ್ ಹೆಡರ್, ಮರೆಮಾಚಿದ ಖಾತೆ ಸಂಖ್ಯೆ (XX4819), ಯಾವುದೇ ಲಿಂಕ್ ಅಥವಾ ಹಣದ ಬೇಡಿಕೆ ಇಲ್ಲ, ಮತ್ತು ಸುರಕ್ಷತಾ ಎಚ್ಚರಿಕೆ ಇದೆ.',
    },
    {
      id: 'kn-safe-2',
      category: 'safe',
      message:
        'From: AD-SBIINB\nಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಹೋಮ್ ಲೋನ್ XX2104 ಕ್ಕೆ ₹4,900 EMI ಪಾವತಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ. ರಸೀದಿಯನ್ನು ಅಧಿಕೃತ SBI ಆ್ಯಪ್‌ನಲ್ಲಿ ನೋಡಿ.',
      reason:
        'ಇದು ಸಾಮಾನ್ಯ ಪಾವತಿ ರಸೀದಿ. ಇದರಲ್ಲಿ ಅನುಮಾನಾಸ್ಪದ ಲಿಂಕ್, ಬೆದರಿಕೆ ಅಥವಾ OTP ಬೇಡಿಕೆ ಇಲ್ಲ.',
    },
  ],
  te: [
    {
      id: 'te-scam-1',
      category: 'scam',
      message:
        'From: +91 98210 44123\nఅభినందనలు! సిబిల్ లేకుండా 0% వడ్డీతో ₹60,000 తక్షణ లోన్ ఆమోదించబడింది. డబ్బు పొందಲು 1 గంటలో ₹1,250 ప్రాసెసింగ్ ఫీజు UPI చేయండి.',
      reason:
        'నిజమైన బ్యాంకులు రుణం ఇచ్చే ముందు UPI ఫీజు అడగవు మరియు సిబిల్ లేకుండా 0% వడ్డీ హామీ ఇవ్వవు.',
    },
    {
      id: 'te-scam-2',
      category: 'scam',
      message:
        'From: +91 77421 00918\nహెచ్చరిక: మీ KYC గడువు ముగిసింది. ప్లే స్టోర్ బయట నుండి FastCash.apk ఇన్‌స్టాల్ చేసి OTP, ఆధార్ ఇవ్వండి లేకపోతే ఖాతా బ్లాక్ అవుతుంది.',
      reason:
        'ప్లే స్టోర్ బయటి .apk యాప్, ఖాతా బ్లాక్ బెదిరింపు మరియు OTP/ఆధార్ అడగడం స్పష్టమైన మోసం.',
    },
    {
      id: 'te-sus-1',
      category: 'suspicious',
      message:
        'From: +91 90012 34811\nనమస్కారం, ప్రత్యేక పర్సనల్ లోన్ ఆఫర్ ఉంది. వివరాలకు WhatsApp లో YES అని పంపండి.',
      reason:
        'డబ్బు లేదా OTP ఇంకా అడగలేదు, కానీ బ్యాంకు పేరు లేదు మరియు వ్యక్తిగత నంబర్ నుండి WhatsApp కు రమ్మంటోంది.',
    },
    {
      id: 'te-sus-2',
      category: 'suspicious',
      message:
        'From: AX-LOANDK\nప్రియమైన వినియోగదారు, మీ లోన్ లిమిట్ సిద్ధంగా ఉంది. ఆఫర్ కోసం ఈరోజే పత్రాలను చూడండి.',
      reason:
        'బ్యాంకు పేరు స్పష్టంగా లేదు మరియు స్వల్ప తొందరపాటు ఉంది. అధికారిక యాప్‌లోనే నిర్ధారించుకోండి.',
    },
    {
      id: 'te-safe-1',
      category: 'safe',
      message:
        'From: VM-HDFCBK\nప్రియమైన ఖాతాదారుడా, మీ ఖాతా XX4819 EMI ₹6,420 5న గడువు ఉంది. బ్యాంక్ ఎప్పుడూ OTP లేదా ముందస్తు ఫీజు అడగదు.',
      reason:
        'అధికారిక బ్యాంక్ హెడర్, మాస్క్ చేసిన ఖాతా సంఖ్య, అనుమానాస్పద లింక్ లేదా ఫీజు డిమాండ్ లేవు.',
    },
    {
      id: 'te-safe-2',
      category: 'safe',
      message:
        'From: AD-SBIINB\nధన్యవాదాలు! మీ హోమ్ లోన్ XX2104 EMI ₹4,900 అందింది. రశీదు అధికారిక SBI యాప్‌లో చూడండి.',
      reason:
        'ఇది సాధారణ చెల్లింపు రశీదు — ఎటువంటి బెదిరింపు లేదా OTP అభ్యర్థన లేదు.',
    },
  ],
  ta: [
    {
      id: 'ta-scam-1',
      category: 'scam',
      message:
        'From: +91 98210 44123\nவாழ்த்துக்கள்! சிபில் இல்லாமல் 0% வட்டியில் ₹60,000 உடனடி கடன். பணம் பெற 1 மணி நேரத்தில் ₹1,250 செயலாக்க கட்டணம் UPI செய்யவும்.',
      reason:
        'உண்மையான வங்கிகள் கடன் வழங்கும் முன் UPI கட்டணம் கேட்பதில்லை; சிபில் இல்லாமல் 0% வட்டி உறுதியளிக்காது.',
    },
    {
      id: 'ta-scam-2',
      category: 'scam',
      message:
        'From: +91 77421 00918\nஎச்சரிக்கை: உங்கள் KYC காலாவதியானது. பிளே ஸ்டோர் வெளியே FastCash.apk நிறுவி OTP, ஆதார் உள்ளிடவும்; இல்லையேல் கணக்கு முடக்கப்படும்.',
      reason:
        'வெளியிலிருந்து .apk செயலி நிறுவச் சொல்வதும், கணக்கு முடக்க மிரட்டலும், OTP/ஆதார் கேட்பதும் மோசடி அறிகுறிகள்.',
    },
    {
      id: 'ta-sus-1',
      category: 'suspicious',
      message:
        'From: +91 90012 34811\nவணக்கம், சிறப்பு தனிநபர் கடன் சலுகை உள்ளது. விவரங்களுக்கு WhatsApp இல் YES என அனுப்பவும்.',
      reason:
        'இன்னும் பணம் அல்லது OTP கேட்கவில்லை, ஆனால் வங்கி பெயர் இல்லை மற்றும் தனிப்பட்ட எண் WhatsApp-க்கு அழைக்கிறது.',
    },
    {
      id: 'ta-sus-2',
      category: 'suspicious',
      message:
        'From: AX-LOANDK\nஅன்பான பயனரே, உங்கள் கடன் வரம்பு தயாராக உள்ளது. சலுகையைத் தக்கவைக்க இன்றே ஆவணங்களைப் பாருங்கள்.',
      reason:
        'உண்மையான வங்கிப் பெயர் குறிப்பிடப்படவில்லை; சிறிய அவசரம் உள்ளது. அதிகாரப்பூர்வ செயலியில் மட்டுமே சரிபார்க்கவும்.',
    },
    {
      id: 'ta-safe-1',
      category: 'safe',
      message:
        'From: VM-HDFCBK\nஅன்பான வாடிக்கையாளரே, கடன் கணக்கு XX4819 EMI ₹6,420 5ம் தேதி நிலுவை. வங்கி எப்போதும் OTP அல்லது முன்பண கட்டணம் கேட்பதில்லை.',
      reason:
        'அதிகாரப்பூர்வ வங்கி அனுப்புநர், மறைக்கப்பட்ட கணக்கு எண், ஆபத்தான இணைப்பு அல்லது கட்டணக் கோரிக்கை இல்லை.',
    },
    {
      id: 'ta-safe-2',
      category: 'safe',
      message:
        'From: AD-SBIINB\nநன்றி! உங்கள் வீட்டுக் கடன் XX2104 EMI ₹4,900 பெறப்பட்டது. ரசீது அதிகாரப்பூர்வ SBI செயலியில் உள்ளது.',
      reason:
        'இது சாதாரண கட்டண ரசீது மட்டுமே; எந்த மிரட்டலும் OTP கோரிக்கையும் இல்லை.',
    },
  ],
};

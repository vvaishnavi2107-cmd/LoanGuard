export type PresetId = 'fee-sms' | 'apk-app' | 'legit-emi';

export interface DemoPreset {
  id: PresetId;
  tag: 'scam' | 'safe';
  sender: string;
  text: string;
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'fee-sms',
    tag: 'scam',
    sender: '+91 98110 44219',
    text: `From: +91 98110 44219
CONGRATS! Pre-approved Rs. 50,000 instant personal loan with NO CIBIL check, 0% interest & guaranteed approval! Pay Rs. 1,499 processing + insurance fee within 1 hour to release funds. RBI govt approved offer. Complete KYC & share O T P on hxxp://sbi-kyc-verify.xyz/loan/approve?id=482`,
  },
  {
    id: 'apk-app',
    tag: 'scam',
    sender: '+91 70452 99104',
    text: `From: +91 70452 99104
Urgent Loan Credit Rs. 25,000 approved today! Do not search Play Store — install FastRupeePro.apk directly from https://bit.ly/fast-cash-apk and allow contacts access for instant disbursal. Expires in 30 minutes.`,
  },
  {
    id: 'legit-emi',
    tag: 'safe',
    sender: 'VM-HDFCBK',
    text: `From: VM-HDFCBK
Dear Customer, reminder: your Personal Loan EMI of Rs. 6,420 for Loan A/c XX4819 is due on 05 Jan 2027. Kindly ensure sufficient balance in your linked account. Manage details via official portal hdfcbank.com. HDFC Bank never asks for OTP, PIN, or advance fee over SMS.`,
  },
];

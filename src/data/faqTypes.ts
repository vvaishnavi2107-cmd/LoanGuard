import type { LangCode } from './langMeta';
import type { SensitiveKind } from '../engine/sensitiveGuard';

export type FaqId =
  | 'upfront_fee'
  | 'apk_apps'
  | 'verify_lender'
  | 'cibil_myth'
  | 'harassment'
  | 'shared_otp'
  | 'report_scam'
  | 'kyc_links'
  | 'fake_rbi'
  | 'check_sms';

export interface AskCopySet {
  title: string;
  subtitle: string;
  welcome: string;
  placeholder: string;
  sendBtn: string;
  clearBtn: string;
  youLabel: string;
  botLabel: string;
  tapToSpeak: string;
  listening: string;
  micStart: string;
  micStop: string;
  micUnsupported: string;
  micError: string;
  sensitiveWarning: string;
  sensitiveLabels: Record<SensitiveKind, string>;
  abstainReply: string;
  scanIntro: string;
  scanReasonsHeader: string;
  scanStepsHeader: string;
  scanSteps: {
    bad: string;
    warn: string;
    good: string;
  };
}

export interface QuickReplyChip {
  id: FaqId;
  label: string;
}

export interface FaqEntry {
  id: FaqId;
  keywords: string[];
  answers: Record<LangCode, string>;
}

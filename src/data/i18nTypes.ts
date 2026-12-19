import type { LangCode } from './langMeta';
import type { PresetId } from './presets';

export type RuleId =
  | 'upfront_fee'
  | 'guaranteed_no_cibil'
  | 'urgency_threat'
  | 'sensitive_info'
  | 'apk_install'
  | 'fake_rbi_govt'
  | 'unofficial_sender'
  | 'missing_lender'
  | 'official_domain'
  | 'otp_warning_present'
  | 'emi_reminder_pattern';

export type LinkFlagId =
  | 'url_shortener'
  | 'raw_ip'
  | 'punycode'
  | 'odd_tld'
  | 'apk_link'
  | 'excess_subdomains'
  | 'suspicious_path'
  | 'lookalike_domain'
  | 'brand_in_foreign_host'
  | 'insecure_http'
  | 'defanged_scheme'
  | 'at_symbol_trick'
  | 'allowlisted_official';

export interface GuideItem {
  title: string;
  body: string;
  detail?: string;
}

export interface Translation {
  privacyBanner: string;
  themeToLight: string;
  themeToDark: string;
  heroKicker: string;
  heroTitle: string;
  heroSub: string;
  tabs: {
    scan: string;
    ask: string;
    eval: string;
    guide: string;
  };
  scan: {
    presetsLabel: string;
    presetNames: Record<PresetId, string>;
    presetTagScam: string;
    presetTagSafe: string;
    inputLabel: string;
    placeholder: string;
    pasteBtn: string;
    clearBtn: string;
    checkBtn: string;
    shortcutHint: string;
    pasteBlocked: string;
    pasteEmpty: string;
    emptyWarning: string;
    detectedScriptLabel: string;
    verdictLabels: {
      good: string;
      warn: string;
      bad: string;
    };
    verdictSummaries: {
      good: string;
      warn: string;
      bad: string;
    };
    scoreSuffix: string;
    scaleLow: string;
    scaleMid: string;
    scaleHigh: string;
    listenBtn: string;
    stopBtn: string;
    scoreSpoken: string;
    reasonsSpokenIntro: string;
    linkSpokenIntro: string;
    breakdownTitle: string;
    rulesLayer: string;
    linkLayer: string;
    mlLayer: string;
    reasonsTitle: string;
    noStrongFlags: string;
    linkReportTitle: string;
    linkPlainNotice: string;
    noLinksFound: string;
    linkHostLabel: string;
    linkLookalikeLabel: string;
    linkStatusSafe: string;
    linkStatusWarn: string;
    linkStatusBad: string;
    mlTokensTitle: string;
    mlTokensNote: string;
    mlCleanNote: string;
    nextStepCta: string;
    severityBad: string;
    severityWarn: string;
    severityGood: string;
  };
  rules: Record<RuleId, { title: string; body: string }>;
  linkFlags: Record<LinkFlagId, { title: string; body: string }>;
  eval: {
    title: string;
    intro: string;
    layers: { step: string; title: string; weight: string; desc: string }[];
    combineTitle: string;
    combineBody: string;
    tableTitle: string;
    tableSub: string;
    cols: {
      language: string;
      samples: string;
      accuracy: string;
      recall: string;
      fpr: string;
    };
    langNames: Record<LangCode, string>;
    overallRow: string;
    caveatTitle: string;
    caveatBody: string;
  };
  guide: {
    title: string;
    intro: string;
    helplineLabel: string;
    helplineSub: string;
    progressLabel: string;
    resetChecks: string;
    steps: GuideItem[];
    disclaimerTitle: string;
    disclaimerBody: string;
  };
}

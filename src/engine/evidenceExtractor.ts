import type { Translation } from '../data/i18n';
import type { ScanResult } from './analyzer';
import { normalizeDigits } from './normalize';

export interface ExtractedEvidence {
  upiIds: string[];
  phones: string[];
  urls: string[];
}

// Common email domains excluded so bank/support email addresses are not mistaken for UPI handles
const EMAIL_DOMAIN_EXCLUSIONS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'rediffmail.com',
  'proton.me',
  'protonmail.com',
]);

// Known UPI handle regex (e.g., merchant@okaxis, 9876543210@ybl, helpdesk@paytm, fastcash@upi)
const UPI_ID_RE = /\b([a-zA-Z0-9._-]{2,48}@[a-zA-Z][a-zA-Z0-9]{1,24})\b/g;

// Indian mobile numbers (+91 optional, 10 digits starting 6-9 with optional spaces/dashes)
const PHONE_RE = /(?<!\d)(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})(?!\d)/g;

function uniqueStrings(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item.trim());
  }
  return out;
}

/**
 * Purely local regex extraction of suspect UPI IDs, phone numbers, and URLs.
 * Never makes any network calls or fetches any extracted URL.
 */
export function extractEvidence(rawMessage: string, result: ScanResult): ExtractedEvidence {
  const normalized = normalizeDigits(rawMessage.normalize('NFKC'));

  const rawUpiMatches = normalized.match(UPI_ID_RE) ?? [];
  const upiIds = uniqueStrings(
    rawUpiMatches.filter((candidate) => {
      const domain = candidate.split('@')[1]?.toLowerCase() ?? '';
      // Exclude standard email domains with dots or known mail providers
      if (domain.includes('.') || EMAIL_DOMAIN_EXCLUSIONS.has(domain)) return false;
      // Exclude bare "@gmail" etc.
      if (['gmail', 'yahoo', 'outlook', 'hotmail', 'icloud'].includes(domain)) return false;
      return true;
    })
  );

  const phonesList: string[] = [];
  for (const m of normalized.matchAll(PHONE_RE)) {
    const digits = (m[1] ?? '').replace(/\D/g, '');
    if (digits.length === 10) {
      phonesList.push(`+91 ${digits.slice(0, 5)} ${digits.slice(5)}`);
    }
  }
  const phones = uniqueStrings(phonesList);

  // Pull suspicious URLs from the static non-clickable link analyzer first
  const flaggedLinks = result.linkReports
    .filter((l) => l.status !== 'safe')
    .map((l) => l.raw);
  const allLinks =
    flaggedLinks.length > 0 ? flaggedLinks : result.linkReports.map((l) => l.raw);
  const urls = uniqueStrings(allLinks);

  return { upiIds, phones, urls };
}

/**
 * Redacts any 4-8 digit OTP, PIN, CVV, or verification codes before placing text
 * into a shareable cybercrime report draft.
 */
export function redactSensitiveCodes(rawMessage: string): string {
  const normalized = normalizeDigits(rawMessage.normalize('NFKC'));

  // First pass: redact 3-8 digit codes right next to OTP / PIN / CVV / code / password labels
  let redacted = normalized.replace(
    /(\b(?:otp|mpin|upi\s*pin|atm\s*pin|pin|cvv|code|passcode|password)\b[^\d]{0,18})(\d{3,8})(?!\d)/gi,
    '$1[REDACTED]'
  );

  // Second pass: redact standalone 4-8 digit numbers while preserving 10-digit phones (including spaced 5+5), 1930 helpline, and years
  redacted = redacted.replace(
    /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)|(?<!\d)(\d{4,8})(?!\d)/g,
    (fullMatch, standaloneDigits: string | undefined) => {
      if (!standaloneDigits) return fullMatch; // preserved phone number
      if (standaloneDigits === '1930') return standaloneDigits;
      if (/^(19|20)\d{2}$/.test(standaloneDigits)) return standaloneDigits;
      return '[REDACTED]';
    }
  );

  return redacted.trim();
}

export function buildCybercrimeReportDraft(
  rawMessage: string,
  result: ScanResult,
  evidence: ExtractedEvidence,
  t: Translation
): string {
  const verdictLabel = t.scan.verdictLabels[result.verdict].toUpperCase();
  const timestamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const redFlags = result.ruleHits
    .filter((h) => h.severity !== 'good')
    .slice(0, 5)
    .map((h) => `- ${t.rules[h.id].title}`);

  const lines: string[] = [
    '=== CYBERCRIME / 1930 INCIDENT REPORT DRAFT ===',
    'Generated locally by LoanGuard using sample/mock data for demo purposes',
    '',
    `Date (Local Device): ${timestamp}`,
    `Assessment: ${verdictLabel} (${result.riskScore} / 100)`,
    `Detected Script: ${result.detectedScript.label}`,
    '',
    '--- Extracted Suspect Evidence ---',
    `UPI IDs: ${evidence.upiIds.length > 0 ? evidence.upiIds.join(', ') : 'None detected'}`,
    `Phone Numbers: ${evidence.phones.length > 0 ? evidence.phones.join(', ') : 'None detected'}`,
    `Suspicious URLs: ${evidence.urls.length > 0 ? evidence.urls.join(', ') : 'None detected'}`,
    '',
    '--- Key Red Flags ---',
    ...(redFlags.length > 0 ? redFlags : ['- Risk score crossed suspicious threshold (45+).']),
    '',
    '--- Message Text (4-8 digit OTP/PIN/CVV codes redacted) ---',
    redactSensitiveCodes(rawMessage) || '[Empty message]',
    '',
    '--- Official Reporting Channels ---',
    '- National Cybercrime Helpline: 1930',
    '- Online Portal: https://cybercrime.gov.in',
    '- RBI Sachet Portal: https://sachet.rbi.org.in',
  ];

  return lines.join('\n');
}

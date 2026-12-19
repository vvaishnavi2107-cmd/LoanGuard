import {
  BANK_ALLOWLIST,
  MULTI_PART_PUBLIC_SUFFIXES,
  ODD_TLDS,
  SUSPICIOUS_PATH_KEYWORDS,
  URL_SHORTENERS,
} from '../data/banks';
import type { LinkFlagId } from '../data/i18n';
import { normalizeDefangedText } from './normalize';

export interface LinkFlag {
  id: LinkFlagId;
  severity: 'bad' | 'warn' | 'good';
  points: number;
  detail?: string;
}

export interface LinkReport {
  raw: string;
  host: string;
  apex: string;
  riskScore: number; // 0-100
  status: 'safe' | 'warn' | 'bad';
  flags: LinkFlag[];
  lookalikeTarget?: string;
  editDistance?: number;
  matchedOfficial?: string;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = new Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function extractApexDomain(host: string): { apex: string; subdomainParts: string[]; tld: string } {
  const clean = host.toLowerCase().replace(/\.+$/, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) {
    return {
      apex: clean,
      subdomainParts: [],
      tld: parts[parts.length - 1] ?? '',
    };
  }
  const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  if (MULTI_PART_PUBLIC_SUFFIXES.includes(lastTwo)) {
    return {
      apex: parts.slice(-3).join('.'),
      subdomainParts: parts.slice(0, -3),
      tld: lastTwo,
    };
  }
  return {
    apex: parts.slice(-2).join('.'),
    subdomainParts: parts.slice(0, -2),
    tld: parts[parts.length - 1],
  };
}

function isRawIpHost(host: string): boolean {
  // Dotted IPv4
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host)) {
    const octets = host.split('.').map(Number);
    return octets.every((o) => o >= 0 && o <= 255);
  }
  // Hex or integer IPv4 disguise (e.g. 0x7f000001 or 2130706433)
  if (/^0x[0-9a-f]+$/i.test(host) || /^\d{8,10}$/.test(host)) {
    return true;
  }
  return false;
}

function stripTrailingPunct(url: string): string {
  return url.replace(/[),.;:!?'"\]>}]+$/g, '');
}

/**
 * Extracts URL-like strings from text strictly for static plain-text inspection.
 * Never opens, fetches, or renders them as hyperlinks.
 */
export function extractRawLinks(rawText: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (candidate: string) => {
    const trimmed = stripTrailingPunct(candidate.trim());
    if (!trimmed) return;
    // Ignore file-extension-only tokens mistaken as domains (e.g. "FastRupeePro.apk") unless full URL
    if (/^[\w-]+\.apk$/i.test(trimmed)) return;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      found.push(trimmed);
    }
  };

  // Pass 1: Catch defanged schemes directly from original text so we preserve display token
  const schemeRe = /(?:https?|hxxps?|h\*\*ps?):\/\/[^\s<>'"]+/gi;
  for (const m of rawText.matchAll(schemeRe)) {
    pushUnique(m[0]);
  }

  // Pass 2: Work on defanged-normalized copy to catch bare domains, shorteners, raw IPs, punycode
  const normalized = normalizeDefangedText(rawText);
  const bareRe =
    /\b(?:www\.|(?:xn--[a-z0-9-]+\.)+|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:[a-z0-9-]+\.)*)(?:com|in|co\.in|org\.in|gov\.in|net\.in|bank\.in|sbi|org|net|xyz|top|click|loan|ly|me|gl|cc|to|gy|gd|id|club|online|site|shop|info|win|vip|icu|rest|work|buzz|ml|tk|ga|cf|gq|live|support|claim|pw|cyou|cfd|sbs|pro|app|dev|zip|mov|apk)(?:\/[^\s<>'"]*)?/gi;

  // Exclude tokens that are part of email addresses or already captured in full scheme URLs
  for (const m of normalized.matchAll(bareRe)) {
    const token = stripTrailingPunct(m[0]);
    const idx = m.index ?? 0;
    const charBefore = idx > 0 ? normalized[idx - 1] : '';
    const prevSlice = normalized.slice(Math.max(0, idx - 8), idx).toLowerCase();
    if (charBefore === '@') continue;
    if (prevSlice.includes('://')) continue;
    // Skip plain word.apk filenames like "FastRupee.apk"
    if (/^[a-z0-9_-]+\.apk$/i.test(token)) continue;
    // Skip duplicate if already inside a captured full URL
    const lowerToken = token.toLowerCase();
    const alreadySub = [...seen].some((s) => s.includes(lowerToken));
    if (!alreadySub) {
      pushUnique(token);
    }
  }

  // Pass 3: Bare IP URLs with optional port/path (e.g. 103.21.44.12/kyc)
  const ipRe = /\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{2,5})?(?:\/[^\s<>'"]*)?/g;
  for (const m of normalized.matchAll(ipRe)) {
    const token = stripTrailingPunct(m[0]);
    const hostPart = token.split('/')[0].split(':')[0];
    if (isRawIpHost(hostPart)) {
      const alreadySub = [...seen].some((s) => s.includes(token.toLowerCase()));
      if (!alreadySub) pushUnique(token);
    }
  }

  return found;
}

function parseStaticUrl(raw: string): {
  host: string;
  pathAndQuery: string;
  scheme: string;
  hadDefang: boolean;
  hadAtSymbol: boolean;
} {
  const hadDefang = /hxxps?:|h\*\*ps?:|\[\.\]|\(\.\)|\{\.\}/i.test(raw);
  const norm = normalizeDefangedText(raw);
  const hasScheme = /^https?:\/\//i.test(norm);
  const scheme = hasScheme ? norm.split('://')[0].toLowerCase() : '';
  const withoutScheme = hasScheme ? norm.slice(scheme.length + 3) : norm;

  const firstSlash = withoutScheme.indexOf('/');
  const authority = firstSlash === -1 ? withoutScheme : withoutScheme.slice(0, firstSlash);
  const pathAndQuery = firstSlash === -1 ? '' : withoutScheme.slice(firstSlash);

  const hadAtSymbol = authority.includes('@');
  const hostPort = hadAtSymbol ? authority.slice(authority.lastIndexOf('@') + 1) : authority;
  const host = hostPort.split(':')[0].toLowerCase().replace(/^www\./, '');

  return { host, pathAndQuery: pathAndQuery.toLowerCase(), scheme, hadDefang, hadAtSymbol };
}

export function analyzeSingleLink(raw: string): LinkReport {
  const { host, pathAndQuery, scheme, hadDefang, hadAtSymbol } = parseStaticUrl(raw);
  const { apex, subdomainParts, tld } = extractApexDomain(host);
  const flags: LinkFlag[] = [];
  let score = 0;

  let lookalikeTarget: string | undefined;
  let editDistance: number | undefined;
  let matchedOfficial: string | undefined;

  // Check exact official allowlist match first
  const officialMatch = BANK_ALLOWLIST.find(
    (entry) => apex === entry.domain || host === entry.domain || host.endsWith(`.${entry.domain}`)
  );

  if (hadDefang) {
    flags.push({ id: 'defanged_scheme', severity: 'warn', points: 14 });
    score += 14;
  }

  if (hadAtSymbol) {
    flags.push({ id: 'at_symbol_trick', severity: 'bad', points: 28 });
    score += 28;
  }

  if (scheme === 'http' && !officialMatch) {
    flags.push({ id: 'insecure_http', severity: 'warn', points: 10 });
    score += 10;
  }

  if (isRawIpHost(host)) {
    flags.push({ id: 'raw_ip', severity: 'bad', points: 45, detail: host });
    score += 45;
  }

  if (host.includes('xn--') || raw.toLowerCase().includes('xn--')) {
    flags.push({ id: 'punycode', severity: 'bad', points: 40, detail: host });
    score += 40;
  }

  if (URL_SHORTENERS.has(apex) || URL_SHORTENERS.has(host)) {
    flags.push({ id: 'url_shortener', severity: 'warn', points: 26, detail: apex });
    score += 26;
  }

  // .apk download link detection
  if (/\.apk(\?|$|#)/i.test(pathAndQuery) || /\/apk\b/i.test(pathAndQuery) || /\bapk\b/i.test(pathAndQuery)) {
    flags.push({ id: 'apk_link', severity: 'bad', points: 48 });
    score += 48;
  }

  // Odd/high-risk TLDs (ignore if somehow official)
  const lastLabel = tld.split('.').pop() ?? tld;
  if (!officialMatch && ODD_TLDS.has(lastLabel)) {
    flags.push({ id: 'odd_tld', severity: 'bad', points: 24, detail: `.${lastLabel}` });
    score += 24;
  }

  // Excessive subdomains (e.g., sbi.kyc.login.fake.xyz)
  if (!officialMatch && subdomainParts.length >= 2) {
    flags.push({
      id: 'excess_subdomains',
      severity: subdomainParts.length >= 3 ? 'bad' : 'warn',
      points: subdomainParts.length >= 3 ? 28 : 16,
      detail: `${subdomainParts.length} subdomains`,
    });
    score += subdomainParts.length >= 3 ? 28 : 16;
  }

  // Suspicious path/query keywords
  if (!officialMatch) {
    const matchedKw = SUSPICIOUS_PATH_KEYWORDS.filter((kw) =>
      pathAndQuery.includes(kw)
    );
    if (matchedKw.length > 0) {
      const pts = Math.min(26, 10 + matchedKw.length * 6);
      flags.push({
        id: 'suspicious_path',
        severity: matchedKw.length >= 2 ? 'bad' : 'warn',
        points: pts,
        detail: matchedKw.slice(0, 4).join(', '),
      });
      score += pts;
    }
  }

  // Official match vs. Levenshtein lookalike & brand impersonation
  if (officialMatch && !hadAtSymbol) {
    matchedOfficial = `${officialMatch.brand} (${officialMatch.domain})`;
    flags.push({
      id: 'allowlisted_official',
      severity: 'good',
      points: 0,
      detail: officialMatch.domain,
    });
  } else if (!isRawIpHost(host) && !URL_SHORTENERS.has(apex)) {
    const apexLabel = apex.split('.')[0] ?? apex;
    const hostLabels = host.split('.');
    const fullHostNoDots = host.replace(/[^a-z0-9]/g, '');

    let bestDist = Infinity;
    let bestEntity: typeof BANK_ALLOWLIST[number] | undefined;

    for (const entity of BANK_ALLOWLIST) {
      const targetLabel = entity.domain.split('.')[0];
      // Direct label distance check (catches hdfcbnk.com, icic1bank.com, bajajflnserv.in, kotk.com)
      if (targetLabel.length >= 4 && apexLabel.length >= 4) {
        const dist = levenshtein(apexLabel, targetLabel);
        const maxAllowed = targetLabel.length >= 8 ? 2 : 1;
        if (dist > 0 && dist <= maxAllowed && dist < bestDist) {
          bestDist = dist;
          bestEntity = entity;
        }
      }
      // Also check hyphen-stripped prefix/segment distance (e.g. "hdfcbnk-loan" -> "hdfcbnk" vs "hdfcbank")
      const segments = apexLabel.split('-').filter((s) => s.length >= 4);
      for (const seg of segments) {
        if (targetLabel.length >= 4) {
          const dist = levenshtein(seg, targetLabel);
          if (dist > 0 && dist <= 1 && dist < bestDist) {
            bestDist = dist;
            bestEntity = entity;
          }
        }
      }
    }

    if (bestEntity) {
      lookalikeTarget = `${bestEntity.brand} (${bestEntity.domain})`;
      editDistance = bestDist;
      flags.push({
        id: 'lookalike_domain',
        severity: 'bad',
        points: 42,
        detail: `${bestEntity.domain} (edit distance ${bestDist})`,
      });
      score += 42;
    } else {
      // Check if an official brand alias appears inside a foreign host (e.g. sbi-kyc-verify.xyz, kotak-loan.click)
      const brandHit = BANK_ALLOWLIST.find((entity) =>
        entity.aliases.some((alias) => {
          if (alias.length < 3) return false;
          if (alias.length === 3) {
            return hostLabels.some((lbl) => lbl === alias || lbl.startsWith(`${alias}-`) || lbl.endsWith(`-${alias}`));
          }
          return fullHostNoDots.includes(alias);
        })
      );
      if (brandHit) {
        lookalikeTarget = `${brandHit.brand} (${brandHit.domain})`;
        flags.push({
          id: 'brand_in_foreign_host',
          severity: 'bad',
          points: 34,
          detail: `${brandHit.brand} vs ${apex}`,
        });
        score += 34;
      }
    }
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const status: 'safe' | 'warn' | 'bad' =
    clamped >= 45 ? 'bad' : clamped >= 16 ? 'warn' : 'safe';

  return {
    raw,
    host,
    apex,
    riskScore: clamped,
    status,
    flags,
    lookalikeTarget,
    editDistance,
    matchedOfficial,
  };
}

export function analyzeLinksInText(rawText: string): LinkReport[] {
  const urls = extractRawLinks(rawText);
  return urls.map((u) => analyzeSingleLink(u));
}

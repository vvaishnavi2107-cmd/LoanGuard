import { analyzeLinksInText, type LinkReport } from './linkAnalyzer';
import { classifyWithLocalML, type MLTokenContribution } from './naiveBayes';
import { evaluateRules, type RuleHit } from './rules';
import { detectScript, type ScriptDetectionResult } from './scriptDetect';

export type Verdict = 'good' | 'warn' | 'bad';

export interface ScanResult {
  riskScore: number; // 0-100 calibrated composite
  verdict: Verdict;
  rulesScore: number;
  linkScore: number;
  hasLinks: boolean;
  mlScore: number;
  detectedScript: ScriptDetectionResult;
  ruleHits: RuleHit[];
  linkReports: LinkReport[];
  mlTopTokens: MLTokenContribution[];
}

export function analyzeMessage(rawText: string): ScanResult {
  const trimmed = rawText.trim();
  const detectedScript = detectScript(trimmed);
  const linkReports = analyzeLinksInText(trimmed);
  const rulesOut = evaluateRules(trimmed, linkReports);
  const mlOut = classifyWithLocalML(trimmed);

  const hasLinks = linkReports.length > 0;
  const maxLinkScore = hasLinks ? Math.max(...linkReports.map((l) => l.riskScore)) : 0;

  let combined: number;
  if (hasLinks) {
    combined = rulesOut.score * 0.45 + maxLinkScore * 0.30 + mlOut.scamProb * 0.25;
  } else {
    combined = rulesOut.score * 0.62 + mlOut.scamProb * 0.38;
  }

  let floor = rulesOut.criticalFloor;
  if (hasLinks) {
    const hasApkUrl = linkReports.some((l) => l.flags.some((f) => f.id === 'apk_link'));
    const hasLookalike = linkReports.some((l) =>
      l.flags.some((f) => f.id === 'lookalike_domain' || f.id === 'punycode' || f.id === 'raw_ip')
    );
    if (hasApkUrl) floor = Math.max(floor, 74);
    else if (hasLookalike) floor = Math.max(floor, 58);
  }

  const hasAnyBadRule = rulesOut.hits.some((h) => h.severity === 'bad');
  const hasAnyWarnRule = rulesOut.hits.some((h) => h.severity === 'warn');
  const hasAnyRiskyLink = linkReports.some((l) => l.status !== 'safe');
  const hasOfficialDomain = rulesOut.hits.some((h) => h.id === 'official_domain');
  if (!hasAnyBadRule && !hasAnyWarnRule && !hasAnyRiskyLink && hasOfficialDomain) {
    combined = Math.min(combined, 24);
  }

  const riskScore = Math.max(0, Math.min(100, Math.round(Math.max(combined, floor))));
  const verdict: Verdict = riskScore >= 65 ? 'bad' : riskScore >= 35 ? 'warn' : 'good';

  const severityOrder = { bad: 0, warn: 1, good: 2 };
  const sortedHits = [...rulesOut.hits].sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity] || b.points - a.points
  );

  return {
    riskScore,
    verdict,
    rulesScore: rulesOut.score,
    linkScore: maxLinkScore,
    hasLinks,
    mlScore: mlOut.scamProb,
    detectedScript,
    ruleHits: sortedHits,
    linkReports,
    mlTopTokens: mlOut.topTokens,
  };
}

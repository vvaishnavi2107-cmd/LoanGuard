import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  PhoneCall,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import type { Translation } from '../data/i18n';
import type { ScanResult } from '../engine/analyzer';
import {
  buildCybercrimeReportDraft,
  extractEvidence,
} from '../engine/evidenceExtractor';
import { shareOrDownloadWarningCard } from '../engine/warningCard';
import { TiltSurface } from './TiltSurface';

interface EmergencyActionKitProps {
  message: string;
  result: ScanResult;
  t: Translation;
}

export function EmergencyActionKit({
  message,
  result,
  t,
}: EmergencyActionKitProps) {
  const [copied, setCopied] = useState(false);
  const [cardStatus, setCardStatus] = useState<'idle' | 'working' | 'shared' | 'downloaded' | 'error'>('idle');

  const evidence = useMemo(() => extractEvidence(message, result), [message, result]);

  const topFlag = useMemo(() => {
    const badOrWarn = result.ruleHits.find((h) => h.severity !== 'good');
    if (badOrWarn) {
      const copy = t.rules[badOrWarn.id];
      return { title: copy.title, body: copy.body };
    }
    const riskyLinkFlag = result.linkReports
      .flatMap((r) => r.flags)
      .find((f) => f.severity !== 'good');
    if (riskyLinkFlag) {
      const copy = t.linkFlags[riskyLinkFlag.id];
      return { title: copy.title, body: copy.body };
    }
    return {
      title: 'Suspicious loan message detected',
      body: t.scan.verdictSummaries[result.verdict],
    };
  }, [result, t]);

  const handleCopyReport = async () => {
    const draft = buildCybercrimeReportDraft(message, result, evidence, t);
    let ok = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(draft);
        ok = true;
      } catch {
        ok = false;
      }
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = draft;
        ta.setAttribute('readonly', 'true');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleShareCard = async () => {
    if (cardStatus === 'working') return;
    setCardStatus('working');
    try {
      const outcome = await shareOrDownloadWarningCard({
        verdictLabel: t.scan.verdictLabels[result.verdict],
        riskScore: result.riskScore,
        topRedFlagTitle: topFlag.title,
        topRedFlagBody: topFlag.body,
      });
      if (outcome === 'shared') {
        setCardStatus('shared');
      } else if (outcome === 'downloaded') {
        setCardStatus('downloaded');
      } else {
        setCardStatus('idle');
      }
      if (outcome !== 'cancelled') {
        window.setTimeout(() => setCardStatus('idle'), 3000);
      }
    } catch {
      setCardStatus('error');
      window.setTimeout(() => setCardStatus('idle'), 3000);
    }
  };

  const hasAnyEvidence =
    evidence.upiIds.length > 0 ||
    evidence.phones.length > 0 ||
    evidence.urls.length > 0;

  return (
    <TiltSurface
      as="section"
      className="card emergency-kit-card card-tilt-shell"
      maxTilt={3.2}
      ariaLabel="Emergency Action Kit"
    >
      <div className="emergency-kit-head">
        <div>
          <span className="section-label emergency-kicker">
            <ShieldAlert
              size={13}
              aria-hidden="true"
              style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }}
            />
            Emergency Action Kit
          </span>
          <h2>Report &amp; Warn Family</h2>
          <p className="meta-line" style={{ margin: '6px 0 0', lineHeight: 1.55 }}>
            Extracted strictly on your device. Links stay plain, non-clickable text and any 4–8 digit OTP/PIN/CVV codes are redacted from the report draft.
          </p>
        </div>
      </div>

      {/* Locally Extracted Suspect Evidence (Strictly Non-Clickable Plain Text) */}
      <div className="evidence-grid">
        <div className="evidence-item">
          <span className="section-label" style={{ marginBottom: 6 }}>
            Suspect UPI IDs
          </span>
          <pre className="link-report-box evidence-box">
            {evidence.upiIds.length > 0 ? evidence.upiIds.join('\n') : 'None detected'}
          </pre>
        </div>

        <div className="evidence-item">
          <span className="section-label" style={{ marginBottom: 6 }}>
            Phone Numbers
          </span>
          <pre className="link-report-box evidence-box">
            {evidence.phones.length > 0 ? evidence.phones.join('\n') : 'None detected'}
          </pre>
        </div>

        <div className="evidence-item evidence-item-full">
          <span className="section-label" style={{ marginBottom: 6 }}>
            Suspicious URLs (non-clickable)
          </span>
          <pre className="link-report-box evidence-box">
            {evidence.urls.length > 0 ? evidence.urls.join('\n') : 'None detected'}
          </pre>
        </div>
      </div>

      {/* Primary Action: Copy 1930 / Cybercrime Report */}
      <div className="emergency-actions">
        <button
          type="button"
          className={`btn ${copied ? 'btn-copied' : 'btn-primary'} emergency-btn-full`}
          onClick={handleCopyReport}
        >
          {copied ? (
            <Check size={16} aria-hidden="true" />
          ) : (
            <Copy size={15} aria-hidden="true" />
          )}
          <span>{copied ? 'Copied ✓' : 'Copy 1930 / Cybercrime Report'}</span>
        </button>

        {/* Side-by-side compact emergency helpline links */}
        <div className="emergency-pair-row">
          <a href="tel:1930" className="btn emergency-link-btn">
            <PhoneCall size={15} aria-hidden="true" />
            <span>Call 1930</span>
          </a>
          <a
            href="https://sachet.rbi.org.in"
            target="_blank"
            rel="noopener noreferrer"
            className="btn emergency-link-btn"
          >
            <span>RBI Sachet ↗</span>
          </a>
        </div>

        {/* Shareable Family Warning Card (Canvas 1080x1080 PNG) */}
        <button
          type="button"
          className="btn emergency-btn-full emergency-share-btn"
          onClick={handleShareCard}
          disabled={cardStatus === 'working'}
        >
          <Share2 size={15} aria-hidden="true" />
          <span>
            {cardStatus === 'working'
              ? 'Creating Warning Card…'
              : cardStatus === 'shared'
                ? 'Warning Card Shared ✓'
                : cardStatus === 'downloaded'
                  ? 'Downloaded loanguard-scam-warning.png ✓'
                  : cardStatus === 'error'
                    ? 'Could not create PNG — try again'
                    : 'Share Warning Card to Family (PNG)'}
          </span>
        </button>
      </div>

      {!hasAnyEvidence && (
        <p className="meta-line" style={{ margin: '10px 0 0' }}>
          No UPI IDs, phone numbers, or suspicious links were found, but the report draft still includes the verdict, red flags, and redacted message text.
        </p>
      )}
    </TiltSurface>
  );
}

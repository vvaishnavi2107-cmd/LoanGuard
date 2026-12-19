import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ClipboardPaste,
  Link2Off,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { DEMO_PRESETS, type PresetId } from '../data/presets';
import type { LangCode, Translation } from '../data/i18n';
import type { ScanResult } from '../engine/analyzer';
import { playLocalizedAudio, stopAllAudio } from '../engine/audio';

interface ScanTabProps {
  lang: LangCode;
  t: Translation;
  message: string;
  activePreset: PresetId | null;
  result: ScanResult | null;
  onMessageChange: (val: string) => void;
  onSelectPreset: (id: PresetId, text: string) => void;
  onCheck: (overrideText?: string) => void;
  onClear: () => void;
  onOpenGuide: () => void;
}

export function ScanTab({
  lang,
  t,
  message,
  activePreset,
  result,
  onMessageChange,
  onSelectPreset,
  onCheck,
  onClear,
  onOpenGuide,
}: ScanTabProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const speechRunIdRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const syncVoices = () => {
      const list = synth.getVoices();
      if (list.length > 0) setVoices(list);
    };
    syncVoices();
    synth.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      synth.removeEventListener?.('voiceschanged', syncVoices);
      speechRunIdRef.current += 1;
      stopAllAudio();
    };
  }, []);

  useEffect(() => {
    speechRunIdRef.current += 1;
    stopAllAudio();
    setSpeaking(false);
    setVoiceNotice(null);
  }, [lang, result]);

  const stopSpeech = () => {
    speechRunIdRef.current += 1;
    stopAllAudio();
    setSpeaking(false);
  };

  const handlePaste = async () => {
    setNotice(null);
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      setNotice(t.scan.pasteBlocked);
      return;
    }
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        setNotice(t.scan.pasteEmpty);
        return;
      }
      onMessageChange(clip);
    } catch {
      setNotice(t.scan.pasteBlocked);
    }
  };

  const handleSubmitCheck = () => {
    if (!message.trim()) {
      setNotice(t.scan.emptyWarning);
      return;
    }
    setNotice(null);
    onCheck();
  };

  const handleListen = () => {
    if (!result) return;
    if (speaking) {
      stopSpeech();
      return;
    }

    const chunks: string[] = [];
    chunks.push(
      `${t.scan.verdictLabels[result.verdict]}. ${t.scan.scoreSpoken.replace(
        '{score}',
        String(result.riskScore)
      )}`
    );
    chunks.push(t.scan.verdictSummaries[result.verdict]);

    const rulesToRead =
      result.verdict === 'good'
        ? result.ruleHits
        : result.ruleHits.filter((h) => h.severity !== 'good');

    if (rulesToRead.length > 0) {
      chunks.push(t.scan.reasonsSpokenIntro);
      for (const hit of rulesToRead) {
        const copy = t.rules[hit.id];
        chunks.push(`${copy.title}. ${copy.body}`);
      }
    }

    const riskyLinkFlags = result.linkReports.flatMap((rep) =>
      rep.flags.filter((f) => (result.verdict === 'good' ? true : f.severity !== 'good'))
    );
    if (riskyLinkFlags.length > 0) {
      const seen = new Set<string>();
      const uniqueFlags = riskyLinkFlags.filter((f) => {
        if (seen.has(f.id)) return false;
        seen.add(f.id);
        return true;
      });
      chunks.push(t.scan.linkSpokenIntro);
      for (const flag of uniqueFlags) {
        const fCopy = t.linkFlags[flag.id];
        chunks.push(`${fCopy.title}. ${fCopy.body}`);
      }
    }

    const runId = ++speechRunIdRef.current;
    playLocalizedAudio({
      lang,
      textChunks: chunks,
      voices,
      onFallbackNotice: (msg) => {
        if (speechRunIdRef.current === runId) setVoiceNotice(msg);
      },
      onStart: () => {
        if (speechRunIdRef.current === runId) setSpeaking(true);
      },
      onEnd: () => {
        if (speechRunIdRef.current === runId) setSpeaking(false);
      },
      isCancelled: () => speechRunIdRef.current !== runId,
    });
  };

  const VerdictIcon =
    result?.verdict === 'bad'
      ? ShieldAlert
      : result?.verdict === 'warn'
        ? AlertTriangle
        : ShieldCheck;

  return (
    <div id="panel-scan" role="tabpanel" aria-labelledby="tab-scan">
      {/* Input Card */}
      <section className="card">
        <span className="section-label">{t.scan.presetsLabel}</span>
        <div className="preset-grid" role="group" aria-label={t.scan.presetsLabel}>
          {DEMO_PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`preset-btn ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setNotice(null);
                  onSelectPreset(preset.id, preset.text);
                }}
              >
                <span className="preset-tag">
                  {preset.tag === 'scam' ? t.scan.presetTagScam : t.scan.presetTagSafe}
                </span>
                <span>{t.scan.presetNames[preset.id]}</span>
              </button>
            );
          })}
        </div>

        <label htmlFor="message-input" className="section-label" style={{ marginTop: 18 }}>
          {t.scan.inputLabel}
        </label>
        <textarea
          id="message-input"
          className="msg-input"
          value={message}
          placeholder={t.scan.placeholder}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => {
            if (notice) setNotice(null);
            onMessageChange(e.target.value);
          }}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              handleSubmitCheck();
            }
          }}
        />

        <div className="action-row">
          <div className="action-left">
            <button type="button" className="btn" onClick={handlePaste}>
              <ClipboardPaste size={15} aria-hidden="true" />
              <span>{t.scan.pasteBtn}</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setNotice(null);
                onClear();
              }}
              disabled={!message && !result}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>{t.scan.clearBtn}</span>
            </button>
          </div>

          <div className="action-left">
            <span className="meta-line">{t.scan.shortcutHint}</span>
            <button type="button" className="btn btn-primary" onClick={handleSubmitCheck}>
              <ScanSearch size={16} aria-hidden="true" />
              <span>{t.scan.checkBtn}</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="status-note warn" role="status">
            {notice}
          </div>
        )}
      </section>

      {/* Verdict Card */}
      {result && (
        <section
          className={`verdict-card ${result.verdict}`}
          aria-live="polite"
          aria-label={t.scan.verdictLabels[result.verdict]}
        >
          <div className="verdict-head">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className={`badge ${result.verdict}`}>
                  <VerdictIcon size={13} aria-hidden="true" />
                  <span>{t.scan.verdictLabels[result.verdict]}</span>
                </span>
                <span className="badge neutral">
                  {t.scan.detectedScriptLabel}: {result.detectedScript.label}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleListen}
                  aria-pressed={speaking}
                >
                  {speaking ? (
                    <Square size={13} aria-hidden="true" />
                  ) : (
                    <Volume2 size={14} aria-hidden="true" />
                  )}
                  <span>{speaking ? t.scan.stopBtn : t.scan.listenBtn}</span>
                </button>
              </div>
              <p
                style={{
                  margin: '10px 0 0',
                  fontSize: 13,
                  lineHeight: 1.6,
                  maxWidth: '58ch',
                  color: 'var(--fg)',
                }}
              >
                {t.scan.verdictSummaries[result.verdict]}
              </p>
            </div>

            <div className="score-readout">
              <span className={`score-num ${result.verdict}`}>{result.riskScore}</span>
              <span className="meta-line">{t.scan.scoreSuffix}</span>
            </div>
          </div>

          {voiceNotice && (
            <div className="status-note warn" role="status">
              {voiceNotice}
            </div>
          )}

          {/* Risk Score Progress Bar */}
          <div
            className="bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={result.riskScore}
          >
            <i className={result.verdict} style={{ width: `${Math.max(2, result.riskScore)}%` }} />
          </div>
          <div className="score-scale">
            <span>{t.scan.scaleLow}</span>
            <span>{t.scan.scaleMid}</span>
            <span>{t.scan.scaleHigh}</span>
          </div>

          {/* Rules vs. Links vs. Local ML Breakdown */}
          <div style={{ marginTop: 16 }}>
            <span className="section-label" style={{ marginBottom: 0 }}>
              {t.scan.breakdownTitle}
            </span>
          </div>
          <div className="breakdown-grid">
            <div className="breakdown-item">
              <div className="breakdown-top">
                <span>{t.scan.rulesLayer}</span>
                <span className="breakdown-val">{result.rulesScore} / 100</span>
              </div>
              <div className="bar thin">
                <i
                  className={
                    result.rulesScore >= 60 ? 'bad' : result.rulesScore >= 25 ? 'warn' : 'good'
                  }
                  style={{ width: `${Math.max(2, result.rulesScore)}%` }}
                />
              </div>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-top">
                <span>{t.scan.linkLayer}</span>
                <span className="breakdown-val">
                  {result.hasLinks ? `${result.linkScore} / 100` : '—'}
                </span>
              </div>
              <div className="bar thin">
                <i
                  className={
                    !result.hasLinks
                      ? 'accent'
                      : result.linkScore >= 45
                        ? 'bad'
                        : result.linkScore >= 16
                          ? 'warn'
                          : 'good'
                  }
                  style={{ width: `${result.hasLinks ? Math.max(2, result.linkScore) : 0}%` }}
                />
              </div>
            </div>

            <div className="breakdown-item">
              <div className="breakdown-top">
                <span>{t.scan.mlLayer}</span>
                <span className="breakdown-val">{result.mlScore}%</span>
              </div>
              <div className="bar thin">
                <i
                  className={result.mlScore >= 65 ? 'bad' : result.mlScore >= 40 ? 'warn' : 'good'}
                  style={{ width: `${Math.max(2, result.mlScore)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Plain-Language Reasons */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <span className="section-label">{t.scan.reasonsTitle}</span>
            {result.ruleHits.length === 0 ? (
              <div className="status-note">{t.scan.noStrongFlags}</div>
            ) : (
              <ul className="reason-list">
                {result.ruleHits.map((hit, idx) => {
                  const copy = t.rules[hit.id];
                  const sevLabel =
                    hit.severity === 'bad'
                      ? t.scan.severityBad
                      : hit.severity === 'warn'
                        ? t.scan.severityWarn
                        : t.scan.severityGood;
                  return (
                    <li key={`${hit.id}-${idx}`} className={`reason-row ${hit.severity}`}>
                      <div className="reason-title">
                        <span>{copy.title}</span>
                        <span className={`badge ${hit.severity}`}>{sevLabel}</span>
                      </div>
                      <div className="reason-body">{copy.body}</div>
                      {hit.evidence && (
                        <div className="meta-line" style={{ marginTop: 2 }}>
                          “{hit.evidence}”
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Strictly Non-Clickable Static Link Report */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
                marginBottom: 10,
              }}
            >
              <span className="section-label" style={{ marginBottom: 0 }}>
                <Link2Off
                  size={12}
                  aria-hidden="true"
                  style={{ display: 'inline', verticalAlign: '-1px', marginRight: 6 }}
                />
                {t.scan.linkReportTitle}
              </span>
              <span className="meta-line">{t.scan.linkPlainNotice}</span>
            </div>

            {result.linkReports.length === 0 ? (
              <pre className="link-report-box">{t.scan.noLinksFound}</pre>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {result.linkReports.map((rep, idx) => {
                  const statusClass =
                    rep.status === 'bad' ? 'bad' : rep.status === 'warn' ? 'warn' : 'good';
                  const statusLabel =
                    rep.status === 'bad'
                      ? t.scan.linkStatusBad
                      : rep.status === 'warn'
                        ? t.scan.linkStatusWarn
                        : t.scan.linkStatusSafe;

                  const reportLines = [
                    `[${idx + 1}] ${rep.raw}`,
                    `${t.scan.linkHostLabel}: ${rep.host}   (${rep.riskScore}/100)`,
                  ];
                  if (rep.lookalikeTarget) {
                    reportLines.push(
                      `${t.scan.linkLookalikeLabel}: ${rep.lookalikeTarget}${
                        typeof rep.editDistance === 'number'
                          ? ` [edit distance: ${rep.editDistance}]`
                          : ''
                      }`
                    );
                  }
                  if (rep.matchedOfficial) {
                    reportLines.push(`${t.scan.linkStatusSafe}: ${rep.matchedOfficial}`);
                  }

                  return (
                    <div key={`${rep.raw}-${idx}`} className="card-inner">
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span className={`badge ${statusClass}`}>{statusLabel}</span>
                        <span className="meta-line" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {rep.riskScore} / 100
                        </span>
                      </div>
                      <pre className={`link-report-box ${statusClass}`}>
                        {reportLines.join('\n')}
                      </pre>
                      {rep.flags.length > 0 && (
                        <ul className="reason-list" style={{ marginTop: 10 }}>
                          {rep.flags.map((flag, fIdx) => {
                            const fCopy = t.linkFlags[flag.id];
                            return (
                              <li
                                key={`${flag.id}-${fIdx}`}
                                className={`reason-row ${flag.severity}`}
                              >
                                <div className="reason-title">
                                  <span>{fCopy.title}</span>
                                  {flag.detail && (
                                    <span className="meta-line">{flag.detail}</span>
                                  )}
                                </div>
                                <div className="reason-body">{fCopy.body}</div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Local ML Clue Tokens */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <span className="section-label">{t.scan.mlTokensTitle}</span>
            {result.mlTopTokens.length > 0 ? (
              <>
                <p className="meta-line" style={{ margin: 0 }}>
                  {t.scan.mlTokensNote}
                </p>
                <div className="token-row">
                  {result.mlTopTokens.map((tok) => (
                    <span
                      key={tok.token}
                      className={`token-chip ${tok.weight > 0 ? 'bad' : 'good'}`}
                    >
                      {tok.token} {tok.weight > 0 ? '+' : '−'}
                      {Math.abs(tok.weight).toFixed(1)}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="meta-line" style={{ margin: 0 }}>
                {t.scan.mlCleanNote}
              </p>
            )}
          </div>

          {/* Next step action */}
          <div
            style={{
              marginTop: 20,
              paddingTop: 16,
              borderTop: '1px solid var(--line)',
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <button type="button" className="btn" onClick={onOpenGuide}>
              <span>{t.scan.nextStepCta}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

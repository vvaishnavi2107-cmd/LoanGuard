import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Send,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { LangCode } from '../data/i18n';
import {
  SANDBOX_MESSAGES,
  pickRandomSandboxMessage,
  type SandboxCategory,
  type SandboxItem,
} from '../data/sandboxMessages';
import { SCAN_FLOW_COPY } from '../data/scanFlowCopy';
import { TiltSurface } from './TiltSurface';

interface SandboxViewProps {
  lang: LangCode;
  onBackToScan: () => void;
}

export function SandboxView({ lang, onBackToScan }: SandboxViewProps) {
  const flow = SCAN_FLOW_COPY[lang];
  const [currentItem, setCurrentItem] = useState<SandboxItem | null>(null);
  const [guess, setGuess] = useState<SandboxCategory | null>(null);
  // Strictly in-memory practice score — never written to localStorage
  const [stats, setStats] = useState<{ correct: number; total: number }>({
    correct: 0,
    total: 0,
  });

  // When the user switches languages while viewing a sandbox message, show the matching category in the new language
  useEffect(() => {
    setCurrentItem((prev) => {
      if (!prev) return null;
      const pool = SANDBOX_MESSAGES[lang] ?? SANDBOX_MESSAGES.en;
      if (pool.some((item) => item.id === prev.id)) return prev;
      const sameCategory = pool.find((item) => item.category === prev.category);
      return sameCategory ?? pool[0] ?? null;
    });
  }, [lang]);

  const handleSendRandom = () => {
    const next = pickRandomSandboxMessage(lang, currentItem?.id);
    setCurrentItem(next);
    setGuess(null);
  };

  const handleGuess = (selected: SandboxCategory) => {
    if (!currentItem || guess !== null) return;
    setGuess(selected);
    const isRight = selected === currentItem.category;
    setStats((prev) => ({
      correct: prev.correct + (isRight ? 1 : 0),
      total: prev.total + 1,
    }));
  };

  const categoryToLabel = (cat: SandboxCategory): string => {
    if (cat === 'scam') return flow.guessScam;
    if (cat === 'suspicious') return flow.guessSuspicious;
    return flow.guessSafe;
  };

  const categoryToTone = (cat: SandboxCategory): 'bad' | 'warn' | 'good' => {
    if (cat === 'scam') return 'bad';
    if (cat === 'suspicious') return 'warn';
    return 'good';
  };

  const isCorrect = currentItem !== null && guess !== null && guess === currentItem.category;

  return (
    <TiltSurface as="section" className="card card-tilt-shell" maxTilt={3.2}>
      <div className="sandbox-head">
        <div>
          <span className="section-label" style={{ marginBottom: 6 }}>
            {flow.stepSandbox}
          </span>
          <h2>{flow.sandboxTitle}</h2>
          <p className="meta-line" style={{ margin: '8px 0 0', maxWidth: '62ch', lineHeight: 1.6 }}>
            {flow.sandboxSubtitle}
          </p>
        </div>

        <div className="sandbox-score-box" aria-live="polite">
          <span className="section-label" style={{ marginBottom: 2 }}>
            {flow.scoreLabel}
          </span>
          <span className="sandbox-score-num">
            {stats.correct} / {stats.total}
          </span>
        </div>
      </div>

      <div className="sandbox-trigger-row">
        <button type="button" className="btn btn-primary" onClick={handleSendRandom}>
          <Send size={15} aria-hidden="true" />
          <span>{currentItem ? flow.sendAnotherBtn : flow.sendMessageBtn}</span>
        </button>

        <button type="button" className="btn btn-ghost" onClick={onBackToScan}>
          <ArrowLeft size={14} aria-hidden="true" />
          <span>{flow.backToScanBtn}</span>
        </button>
      </div>

      {!currentItem ? (
        <div className="status-note" style={{ marginTop: 16 }}>
          {flow.emptyBoxHint}
        </div>
      ) : (
        <div className="sandbox-stage">
          {/* Strictly non-clickable plain text display of the synthetic message */}
          <pre className="link-report-box sandbox-msg-box">{currentItem.message}</pre>

          <span className="section-label" style={{ marginTop: 18, marginBottom: 10 }}>
            {flow.promptChooseGuess}
          </span>

          <div className="guess-grid" role="group" aria-label={flow.promptChooseGuess}>
            {(
              [
                { cat: 'scam', label: flow.guessScam, Icon: ShieldAlert, tone: 'bad' },
                { cat: 'suspicious', label: flow.guessSuspicious, Icon: AlertTriangle, tone: 'warn' },
                { cat: 'safe', label: flow.guessSafe, Icon: ShieldCheck, tone: 'good' },
              ] as const
            ).map(({ cat, label, Icon, tone }) => {
              const isSelected = guess === cat;
              const isAnswer = guess !== null && currentItem.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`guess-btn ${tone} ${isSelected ? 'selected' : ''} ${
                    isAnswer ? 'is-answer' : ''
                  }`}
                  disabled={guess !== null && !isSelected && !isAnswer}
                  aria-pressed={isSelected}
                  onClick={() => handleGuess(cat)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {guess !== null && (
            <div
              className={`sandbox-result-box ${isCorrect ? 'good' : 'bad'}`}
              role="status"
              aria-live="polite"
            >
              <div className="sandbox-result-head">
                <span className={`badge ${isCorrect ? 'good' : 'bad'}`}>
                  {isCorrect ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <XCircle size={13} aria-hidden="true" />
                  )}
                  <span>{isCorrect ? flow.correctBadge : flow.incorrectBadge}</span>
                </span>
                <span className={`badge ${categoryToTone(currentItem.category)}`}>
                  {flow.correctAnswerLabel}: {categoryToLabel(currentItem.category)}
                </span>
              </div>

              <div style={{ marginTop: 12 }}>
                <span className="section-label" style={{ marginBottom: 4 }}>
                  {flow.reasonLabel}
                </span>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.65, color: 'var(--fg)' }}>
                  {currentItem.reason}
                </p>
              </div>

              <div className="action-row" style={{ marginTop: 16 }}>
                <button type="button" className="btn btn-primary" onClick={handleSendRandom}>
                  <Send size={15} aria-hidden="true" />
                  <span>{flow.sendAnotherBtn}</span>
                </button>
                <button type="button" className="btn btn-ghost" onClick={onBackToScan}>
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>{flow.backToScanBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </TiltSurface>
  );
}

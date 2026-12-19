import { useEffect, useRef, useState } from 'react';
import { Check, PhoneCall, RotateCcw, Square, Volume2 } from 'lucide-react';
import type { LangCode, Translation } from '../data/i18n';
import { playLocalizedAudio, stopAllAudio } from '../engine/audio';

interface GuideTabProps {
  lang: LangCode;
  t: Translation;
}

export function GuideTab({ lang, t }: GuideTabProps) {
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [speaking, setSpeaking] = useState(false);
  const runIdRef = useRef(0);

  useEffect(() => {
    runIdRef.current += 1;
    stopAllAudio();
    setSpeaking(false);
    return () => {
      runIdRef.current += 1;
      stopAllAudio();
    };
  }, [lang]);

  const toggleStep = (index: number) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const handleListenSteps = () => {
    if (speaking) {
      runIdRef.current += 1;
      stopAllAudio();
      setSpeaking(false);
      return;
    }

    const runId = ++runIdRef.current;
    playLocalizedAudio({
      lang,
      clipKeys: ['steps'],
      textChunks: [
        t.guide.helplineLabel,
        t.guide.helplineSub,
        ...t.guide.steps.map((s) => `${s.title}. ${s.body}`),
      ],
      onStart: () => {
        if (runIdRef.current === runId) setSpeaking(true);
      },
      onEnd: () => {
        if (runIdRef.current === runId) setSpeaking(false);
      },
      isCancelled: () => runIdRef.current !== runId,
    });
  };

  const completedCount = t.guide.steps.reduce(
    (acc, _, idx) => acc + (checkedSteps[idx] ? 1 : 0),
    0
  );

  return (
    <div id="panel-guide" role="tabpanel" aria-labelledby="tab-guide">
      <section className="card">
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2>{t.guide.title}</h2>
            <p style={{ margin: '8px 0 0', color: 'var(--muted)', fontSize: 13, maxWidth: '60ch' }}>
              {t.guide.intro}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleListenSteps}
              aria-pressed={speaking}
            >
              {speaking ? (
                <Square size={13} aria-hidden="true" />
              ) : (
                <Volume2 size={14} aria-hidden="true" />
              )}
              <span>{speaking ? t.scan.stopBtn : t.scan.listenBtn}</span>
            </button>
            {completedCount > 0 && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setCheckedSteps({})}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>{t.guide.resetChecks}</span>
              </button>
            )}
          </div>
        </div>

        {/* Emergency Helpline Banner Box */}
        <div
          className="card-inner"
          style={{
            marginTop: 16,
            borderColor: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <span className="step-num" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}>
            <PhoneCall size={15} aria-hidden="true" />
          </span>
          <div>
            <div style={{ fontWeight: 500, fontSize: 14, color: 'var(--fg)' }}>
              {t.guide.helplineLabel}
            </div>
            <div className="meta-line" style={{ marginTop: 2 }}>
              {t.guide.helplineSub}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 18,
            marginBottom: 10,
          }}
        >
          <span className="section-label" style={{ marginBottom: 0 }}>
            {completedCount} / {t.guide.steps.length} {t.guide.progressLabel}
          </span>
        </div>

        <ol className="guide-list">
          {t.guide.steps.map((step, idx) => {
            const isChecked = Boolean(checkedSteps[idx]);
            return (
              <li key={idx}>
                <div
                  role="checkbox"
                  tabIndex={0}
                  aria-checked={isChecked}
                  className={`guide-step ${isChecked ? 'checked' : ''}`}
                  onClick={() => toggleStep(idx)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      toggleStep(idx);
                    }
                  }}
                >
                  <span className="step-num" aria-hidden="true">
                    {isChecked ? <Check size={15} /> : `0${idx + 1}`}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13.5, color: 'var(--fg)' }}>
                      {step.title}
                    </div>
                    <p
                      style={{
                        margin: '4px 0 0',
                        fontSize: 12.5,
                        color: isChecked ? 'var(--fg)' : 'var(--muted)',
                        lineHeight: 1.55,
                      }}
                    >
                      {step.body}
                    </p>
                    {step.detail && (
                      <div
                        className="meta-line"
                        style={{
                          marginTop: 6,
                          color: isChecked ? 'var(--good)' : 'var(--accent)',
                        }}
                      >
                        {step.detail}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card">
        <h3>{t.guide.disclaimerTitle}</h3>
        <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.6 }}>
          {t.guide.disclaimerBody}
        </p>
      </section>
    </div>
  );
}

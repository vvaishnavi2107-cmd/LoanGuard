import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, LocateFixed, Lock, MapPin, Square, Volume2, X } from 'lucide-react';
import { LANG_OPTIONS, type LangCode, type LangMeta } from '../data/i18n';
import { playLocalizedAudio, stopAllAudio } from '../engine/audio';
import { detectLanguageFromCoords, type RegionDetectionResult } from '../engine/regionLang';

type GateStep = 'permission' | 'locating' | 'manual';

interface LanguageGateProps {
  mode: 'first-load' | 'reopen';
  initialStep?: 'permission' | 'manual';
  currentLang: LangCode;
  onSelectLanguage: (code: LangCode, detected?: RegionDetectionResult) => void;
  onClose?: () => void;
}

export function LanguageGate({
  mode,
  initialStep = 'permission',
  currentLang,
  onSelectLanguage,
  onClose,
}: LanguageGateProps) {
  const [step, setStep] = useState<GateStep>(initialStep);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [speakingCode, setSpeakingCode] = useState<LangCode | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const runIdRef = useRef(0);

  useEffect(() => {
    setStep(initialStep);
    setStatusMessage(null);
  }, [initialStep, mode]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      const sync = () => {
        const list = synth.getVoices();
        if (list.length > 0) setVoices(list);
      };
      sync();
      synth.addEventListener?.('voiceschanged', sync);
      return () => {
        synth.removeEventListener?.('voiceschanged', sync);
        runIdRef.current += 1;
        stopAllAudio();
      };
    }
    return undefined;
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mode === 'reopen' && onClose) {
        runIdRef.current += 1;
        stopAllAudio();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, onClose]);

  const stopSpeech = () => {
    runIdRef.current += 1;
    stopAllAudio();
    setSpeakingCode(null);
  };

  const handlePreviewSpeech = (opt: LangMeta) => {
    if (speakingCode === opt.code) {
      stopSpeech();
      return;
    }

    const runId = ++runIdRef.current;
    setStatusMessage(null);
    setSpeakingCode(opt.code);

    playLocalizedAudio({
      lang: opt.code,
      clipKey: 'welcome',
      textChunks: [opt.sampleSpeech],
      voices,
      onFallbackNotice: (msg) => {
        if (runIdRef.current === runId && msg) {
          setStatusMessage(msg);
        }
      },
      onEnd: () => {
        if (runIdRef.current === runId) {
          setSpeakingCode(null);
        }
      },
      isCancelled: () => runIdRef.current !== runId,
    });
  };

  const handleAllowLocation = () => {
    stopSpeech();
    setStatusMessage(null);

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatusMessage('Location is not available in this browser. Choose your language below.');
      setStep('manual');
      return;
    }

    setStep('locating');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Coordinates are processed strictly in memory and immediately discarded.
        const detection = detectLanguageFromCoords(
          position.coords.latitude,
          position.coords.longitude
        );
        onSelectLanguage(detection.lang, detection);
      },
      (err) => {
        const msg = (err.message || '').toLowerCase();
        if (msg.includes('permissions policy') || msg.includes('feature policy')) {
          setStatusMessage(
            'This preview frame blocked location access. Open the app in its own browser tab to auto-detect, or choose your language below.'
          );
        } else if (err.code === err.PERMISSION_DENIED) {
          setStatusMessage(
            'Location permission was blocked by the browser or site settings. Enable location for this site, or choose your language below.'
          );
        } else if (err.code === err.TIMEOUT) {
          setStatusMessage(
            'Location lookup timed out (turn on device location/Wi-Fi and retry), or choose your language below.'
          );
        } else {
          setStatusMessage(
            'Your browser could not find an approximate location right now. Please choose your language below.'
          );
        }
        setStep('manual');
      },
      {
        enableHighAccuracy: false,
        timeout: 12000,
        maximumAge: 600000,
      }
    );
  };

  const handlePickManual = (code: LangCode) => {
    stopSpeech();
    onSelectLanguage(code);
  };

  return (
    <div
      className="gate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-gate-title"
    >
      <div className="gate-shell gate-shell-wide">
        {mode === 'first-load' && (
          <div className="gate-brand-row">
            <span className="brand">LoanGuard</span>
            <span className="meta-line" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Lock size={12} aria-hidden="true" />
              <span>100% On-Device</span>
            </span>
          </div>
        )}

        <div className="gate-card">
          <div className="gate-header">
            <div>
              <div className="gate-kicker">
                {step === 'manual' ? 'Manual Language Selection' : 'Regional Language Auto-Detect'}
              </div>
              <h2 id="lang-gate-title">
                {step === 'manual'
                  ? 'Choose your language (10 Indian languages)'
                  : 'Set up your reading language'}
              </h2>
            </div>

            {mode === 'reopen' && onClose && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  stopSpeech();
                  onClose();
                }}
                aria-label="Close language picker"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          {step === 'permission' && (
            <>
              <p className="gate-body">
                Allow location access to auto-select your regional language? Coordinates are
                processed on-device only and never sent to any server.
              </p>

              <div className="gate-privacy-box">
                <MapPin size={14} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Offline bounding-box match strictly across 10 languages: English, हिन्दी, ಕನ್ನಡ,
                  తెలుగు, தமிழ், ਪੰਜਾਬੀ, मराठी, മലയാളം, বাংলা, and ગુજરાતી. Exact location is never
                  saved or logged.
                </span>
              </div>

              <div className="gate-actions">
                <button
                  type="button"
                  className="btn btn-primary gate-btn-lg"
                  onClick={handleAllowLocation}
                >
                  <LocateFixed size={16} aria-hidden="true" />
                  <span>Allow Location</span>
                </button>
                <button
                  type="button"
                  className="btn gate-btn-lg"
                  onClick={() => {
                    setStatusMessage(null);
                    setStep('manual');
                  }}
                >
                  <span>Choose Manually</span>
                </button>
              </div>
            </>
          )}

          {step === 'locating' && (
            <div className="gate-locating">
              <Loader2 size={20} className="spin-icon" aria-hidden="true" />
              <div>
                <div style={{ fontWeight: 500, color: 'var(--fg)' }}>
                  Checking region on-device...
                </div>
                <div className="meta-line" style={{ marginTop: 2 }}>
                  Coordinates stay inside this browser and are discarded right after matching.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ marginLeft: 'auto' }}
                onClick={() => {
                  setStatusMessage(null);
                  setStep('manual');
                }}
              >
                <span>Choose Manually</span>
              </button>
            </div>
          )}

          {step === 'manual' && (
            <>
              {statusMessage && (
                <div className="status-note warn" role="status" style={{ marginTop: 0, marginBottom: 14 }}>
                  {statusMessage}
                </div>
              )}

              <p className="gate-body" style={{ marginBottom: 14 }}>
                Select a language for all alerts, red-flag explanations, voice chat, and safety
                steps. Tap the speaker icon to hear a quick sample.
              </p>

              <div className="manual-lang-grid" role="group" aria-label="10 supported languages">
                {LANG_OPTIONS.map((opt) => {
                  const isCurrent = mode === 'reopen' && currentLang === opt.code;
                  const isSpeaking = speakingCode === opt.code;
                  return (
                    <div
                      key={opt.code}
                      className={`manual-lang-tile ${isCurrent ? 'current' : ''}`}
                    >
                      <button
                        type="button"
                        className="manual-lang-select"
                        onClick={() => handlePickManual(opt.code)}
                      >
                        <div className="manual-lang-top">
                          <span className="manual-lang-native">{opt.nativeLabel}</span>
                          {isCurrent && (
                            <span className="badge good">
                              <Check size={11} aria-hidden="true" />
                              <span>Active</span>
                            </span>
                          )}
                        </div>
                        <span className="manual-lang-sub">
                          {opt.englishName} · {opt.shortTag}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="manual-lang-speak"
                        onClick={() => handlePreviewSpeech(opt)}
                        aria-label={`Listen to ${opt.englishName} sample`}
                        aria-pressed={isSpeaking}
                        title="Listen sample"
                      >
                        {isSpeaking ? (
                          <Square size={13} aria-hidden="true" />
                        ) : (
                          <Volume2 size={15} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: '1px solid var(--line)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span className="meta-line">
                  Only your language code is saved locally in this browser.
                </span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleAllowLocation}
                >
                  <LocateFixed size={14} aria-hidden="true" />
                  <span>Try Auto-Detect</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

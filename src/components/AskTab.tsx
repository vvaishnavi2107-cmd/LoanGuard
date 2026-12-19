import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { TRANSLATIONS, getLangMeta, type LangCode } from '../data/i18n';
import type { ScanResult } from '../engine/analyzer';
import { playLocalizedAudio, stopAllAudio, verdictToClipKey } from '../engine/audio';
import {
  ASK_COPY,
  QUICK_REPLIES,
  processChatTurn,
  type FaqId,
} from '../engine/chatbot';
import { TiltSurface } from './TiltSurface';

interface ChatMessage {
  id: string;
  role: 'me' | 'bot';
  text: string;
  mode?: 'welcome' | 'sensitive' | 'scan' | 'faq' | 'abstain';
  scanResult?: ScanResult;
  lang: LangCode;
  faqId?: FaqId;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecCtor = new () => SpeechRecLike;

function getSpeechRecognitionCtor(): SpeechRecCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecCtor;
    webkitSpeechRecognition?: SpeechRecCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface AskTabProps {
  lang: LangCode;
}

export function AskTab({ lang }: AskTabProps) {
  const askCopy = ASK_COPY[lang];
  const t = TRANSLATIONS[lang];

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-0',
      role: 'bot',
      mode: 'welcome',
      text: ASK_COPY[lang].welcome,
      lang,
    },
  ]);
  const [draft, setDraft] = useState('');
  const [micActive, setMicActive] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const endRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecLike | null>(null);
  const speechRunIdRef = useRef(0);
  const msgCounterRef = useRef(1);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].mode === 'welcome') {
        return [{ ...prev[0], text: ASK_COPY[lang].welcome, lang }];
      }
      return prev;
    });
    setStatusNote(null);
    speechRunIdRef.current += 1;
    stopAllAudio();
    setSpeakingId(null);
  }, [lang]);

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
      recognitionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const stopSpeech = () => {
    speechRunIdRef.current += 1;
    stopAllAudio();
    setSpeakingId(null);
  };

  const handleListenBot = (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      stopSpeech();
      return;
    }

    const lines = msg.text.split(/\n+/).filter(Boolean);
    let clipKeys: string[] | undefined;
    let clipKey: string | undefined;

    if (msg.mode === 'scan' && msg.scanResult) {
      const vClip = verdictToClipKey(msg.scanResult.verdict);
      clipKeys = msg.scanResult.verdict === 'good' ? [vClip] : [vClip, 'steps'];
    } else if (
      msg.mode === 'sensitive' ||
      msg.faqId === 'shared_otp' ||
      msg.faqId === 'report_scam'
    ) {
      clipKeys = ['steps'];
    } else if (msg.mode === 'welcome') {
      clipKey = 'welcome';
    } else if (msg.faqId) {
      clipKey = `faq-${msg.faqId}`;
    }

    const runId = ++speechRunIdRef.current;

    playLocalizedAudio({
      lang: msg.lang,
      clipKey,
      clipKeys,
      textChunks: lines,
      voices,
      onFallbackNotice: (note) => {
        if (speechRunIdRef.current === runId) setStatusNote(note);
      },
      onStart: () => {
        if (speechRunIdRef.current === runId) setSpeakingId(msg.id);
      },
      onEnd: () => {
        if (speechRunIdRef.current === runId) setSpeakingId(null);
      },
      isCancelled: () => speechRunIdRef.current !== runId,
    });
  };

  const sendMessage = (textToSend: string, directFaqId?: FaqId) => {
    const cleaned = textToSend.trim();
    if (!cleaned) return;

    stopSpeech();
    setStatusNote(null);

    const response = processChatTurn(cleaned, lang, directFaqId);
    const userId = `me-${msgCounterRef.current++}`;
    const botId = `bot-${msgCounterRef.current++}`;

    // Never keep raw secret digits in React chat state/DOM when Sensitive-Data Guard fires
    const safeUserDisplay = response.redactedUserText ?? cleaned;

    setMessages((prev) => [
      ...prev,
      {
        id: userId,
        role: 'me',
        text: safeUserDisplay,
        lang,
      },
      {
        id: botId,
        role: 'bot',
        mode: response.mode,
        text: response.text,
        scanResult: response.scanResult,
        faqId: response.faqId,
        lang,
      },
    ]);
    setDraft('');
  };

  const handleToggleMic = () => {
    setStatusNote(null);
    if (micActive && recognitionRef.current) {
      recognitionRef.current.stop();
      setMicActive(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setStatusNote(askCopy.micUnsupported);
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = getLangMeta(lang).speechLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
        if (transcript.trim()) {
          setDraft((prev) =>
            prev.trim() ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()
          );
        }
      };
      rec.onerror = (ev) => {
        const errCode = ev.error ?? '';
        if (errCode && errCode !== 'aborted') {
          setStatusNote(askCopy.micError);
        }
        setMicActive(false);
      };
      rec.onend = () => {
        setMicActive(false);
      };

      recognitionRef.current = rec;
      setMicActive(true);
      rec.start();
    } catch {
      setStatusNote(askCopy.micError);
      setMicActive(false);
    }
  };

  const handleClearChat = () => {
    stopSpeech();
    setStatusNote(null);
    setMessages([
      {
        id: `welcome-${msgCounterRef.current++}`,
        role: 'bot',
        mode: 'welcome',
        text: askCopy.welcome,
        lang,
      },
    ]);
  };

  const quickChips = QUICK_REPLIES[lang];
  const langMeta = getLangMeta(lang);

  return (
    <div id="panel-ask" role="tabpanel" aria-labelledby="tab-ask">
      <section className="card chat-shell">
        <div className="chat-header">
          <div>
            <h2 style={{ fontSize: '1.25rem' }}>{askCopy.title}</h2>
            <p className="meta-line" style={{ margin: '4px 0 0' }}>
              {askCopy.subtitle}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleClearChat}
            disabled={messages.length <= 1}
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>{askCopy.clearBtn}</span>
          </button>
        </div>

        {/* Scrollable Message Thread */}
        <div className="chat-messages" role="log" aria-live="polite" aria-label={askCopy.title}>
          {messages.map((msg, idx) => {
            const isLast = idx === messages.length - 1;
            const VerdictIcon =
              msg.scanResult?.verdict === 'bad'
                ? ShieldAlert
                : msg.scanResult?.verdict === 'warn'
                  ? AlertTriangle
                  : ShieldCheck;

            return (
              <div key={msg.id} className="msg-group">
                <div className={`msg ${msg.role} ${msg.mode === 'sensitive' ? 'sensitive' : ''}`}>
                  <div className="msg-top">
                    <span className="msg-sender">
                      {msg.role === 'me' ? askCopy.youLabel : askCopy.botLabel}
                    </span>

                    {msg.role === 'bot' && (
                      <button
                        type="button"
                        className="msg-listen-btn"
                        onClick={() => handleListenBot(msg)}
                        aria-pressed={speakingId === msg.id}
                      >
                        {speakingId === msg.id ? (
                          <Square size={11} aria-hidden="true" />
                        ) : (
                          <Volume2 size={12} aria-hidden="true" />
                        )}
                        <span>{speakingId === msg.id ? t.scan.stopBtn : t.scan.listenBtn}</span>
                      </button>
                    )}
                  </div>

                  {msg.scanResult && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                        marginBottom: 8,
                      }}
                    >
                      <span className={`badge ${msg.scanResult.verdict}`}>
                        <VerdictIcon size={12} aria-hidden="true" />
                        <span>{t.scan.verdictLabels[msg.scanResult.verdict]}</span>
                      </span>
                      <span className="meta-line" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {msg.scanResult.riskScore} / 100
                      </span>
                    </div>
                  )}

                  <div className="msg-body">{msg.text}</div>

                  {msg.scanResult && msg.scanResult.linkReports.length > 0 && (
                    <pre
                      className={`link-report-box ${
                        msg.scanResult.linkReports.some((l) => l.status === 'bad')
                          ? 'bad'
                          : msg.scanResult.linkReports.some((l) => l.status === 'warn')
                            ? 'warn'
                            : 'good'
                      }`}
                      style={{ marginTop: 10 }}
                    >
                      {msg.scanResult.linkReports
                        .map((rep, rIdx) => {
                          const lines = [
                            `[${rIdx + 1}] ${rep.raw}`,
                            `${t.scan.linkHostLabel}: ${rep.host} (${rep.riskScore}/100)`,
                          ];
                          if (rep.lookalikeTarget) {
                            lines.push(`${t.scan.linkLookalikeLabel}: ${rep.lookalikeTarget}`);
                          }
                          return lines.join('\n');
                        })
                        .join('\n\n')}
                    </pre>
                  )}
                </div>

                {/* Quick-reply suggestion chips below the latest bot reply */}
                {isLast && msg.role === 'bot' && (
                  <div className="quick-chips" role="group" aria-label="Quick safety questions">
                    {quickChips.map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        className="quick-chip"
                        onClick={() => sendMessage(chip.label, chip.id)}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        {statusNote && (
          <div className="status-note warn" role="status" style={{ marginTop: 10 }}>
            {statusNote}
          </div>
        )}

        {/* Prominent 3D Tilted Tap to Speak Voice Mic Tile */}
        <TiltSurface className="mic-tilt-surface" maxTilt={5.5}>
          <button
            type="button"
            className={`btn tap-to-speak-btn ${micActive ? 'recording' : ''}`}
            onClick={handleToggleMic}
            aria-pressed={micActive}
          >
            {micActive ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
            <span>{micActive ? askCopy.listening : askCopy.tapToSpeak}</span>
            <span className="tap-to-speak-locale">{langMeta.speechLang}</span>
          </button>
        </TiltSurface>

        {/* Composer */}
        <form
          className="chat-composer"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(draft);
          }}
        >
          <input
            type="text"
            className="chat-input"
            value={draft}
            placeholder={askCopy.placeholder}
            aria-label={askCopy.placeholder}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setDraft(e.target.value)}
          />

          <button
            type="submit"
            className="btn btn-primary"
            disabled={!draft.trim()}
            aria-label={askCopy.sendBtn}
          >
            <Send size={15} aria-hidden="true" />
            <span>{askCopy.sendBtn}</span>
          </button>
        </form>
      </section>
    </div>
  );
}

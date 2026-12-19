import type { LangCode } from '../data/langMeta';
import { getLangMeta } from '../data/langMeta';
import { findBestVoice, transliterateIndicToLatin } from './transliterate';

export interface PlayAudioOptions {
  lang: LangCode;
  clipKey?: string; // Optional local asset clip: /audio/{lang}-{clipKey}.mp3
  textChunks: string[];
  voices?: SpeechSynthesisVoice[];
  onFallbackNotice?: (msg: string | null) => void;
  onStart?: () => void;
  onEnd?: () => void;
  isCancelled: () => boolean;
}

let activeHtmlAudio: HTMLAudioElement | null = null;

export function stopAllAudio(): void {
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // Ignore audio teardown errors
    }
    activeHtmlAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function sanitizeForSpeech(text: string): string {
  return text
    .replace(/\bhttps?:\/\/\S+/gi, '')
    .replace(/\bhxxps?:\/\/\S+/gi, '')
    .replace(/[•·]/g, '. ')
    .replace(/\//g, ' ')
    .replace(/[_~^]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Natural local audio playback helper:
 * 1) Attempts same-origin local MP3 at `/audio/{lang}-{clip}.mp3` when clipKey is provided.
 * 2) Falls back seamlessly to `window.speechSynthesis` (native regional voice if installed,
 *    or offline phonetic Indic-to-Latin fallback when the device lacks that voice pack).
 * Strictly zero external network requests.
 */
export function playLocalizedAudio(opts: PlayAudioOptions): void {
  const { lang, clipKey, textChunks, onFallbackNotice, onStart, onEnd, isCancelled } = opts;
  stopAllAudio();
  onFallbackNotice?.(null);

  const runSpeechFallback = () => {
    if (isCancelled()) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onFallbackNotice?.('Voice playback is not supported in this browser.');
      onEnd?.();
      return;
    }

    const synth = window.speechSynthesis;
    const meta = getLangMeta(lang);
    const availableVoices = opts.voices && opts.voices.length > 0 ? opts.voices : synth.getVoices();
    const nativeMatch = findBestVoice(availableVoices, lang);

    const needsPhoneticFallback = lang !== 'en' && !nativeMatch.isNativeMatch;
    const voiceToUse = needsPhoneticFallback
      ? findBestVoice(availableVoices, 'en').voice
      : nativeMatch.voice;

    if (needsPhoneticFallback) {
      onFallbackNotice?.(
        `No native ${meta.englishName} (${meta.speechLang}) voice pack found on this device — reading phonetic ${meta.englishName} aloud.`
      );
    } else if (!nativeMatch.isNativeMatch) {
      onFallbackNotice?.(
        `No ${meta.englishName} voice was found on this device. Audio may be unavailable.`
      );
    }

    const cleaned = textChunks
      .map((c) => sanitizeForSpeech(c))
      .map((c) => (needsPhoneticFallback ? transliterateIndicToLatin(c) : c))
      .filter(Boolean);

    if (cleaned.length === 0) {
      onEnd?.();
      return;
    }

    const speakLang = needsPhoneticFallback
      ? voiceToUse?.lang ?? 'en-IN'
      : voiceToUse?.lang ?? meta.speechLang;

    onStart?.();

    const speakIdx = (idx: number) => {
      if (isCancelled()) return;
      if (idx >= cleaned.length) {
        onEnd?.();
        return;
      }

      const utter = new SpeechSynthesisUtterance(cleaned[idx]);
      utter.lang = speakLang;
      if (voiceToUse) utter.voice = voiceToUse;
      utter.rate = lang === 'en' ? 0.96 : 0.9;

      utter.onend = () => {
        if (isCancelled()) return;
        speakIdx(idx + 1);
      };
      utter.onerror = (ev) => {
        if (isCancelled()) return;
        if (ev.error === 'canceled' || ev.error === 'interrupted') {
          onEnd?.();
          return;
        }
        onFallbackNotice?.(
          `Audio playback stopped (${meta.englishName} voice unavailable in this browser).`
        );
        onEnd?.();
      };

      synth.speak(utter);
    };

    speakIdx(0);
  };

  // Try optional local MP3 asset first (/audio/{lang}-{clip}.mp3)
  if (clipKey && typeof Audio !== 'undefined') {
    const localSrc = `/audio/${lang}-${clipKey}.mp3`;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = localSrc;
    activeHtmlAudio = audio;

    let fellBack = false;
    const triggerFallback = () => {
      if (fellBack || isCancelled()) return;
      fellBack = true;
      if (activeHtmlAudio === audio) activeHtmlAudio = null;
      runSpeechFallback();
    };

    audio.onplaying = () => {
      if (!fellBack && !isCancelled()) onStart?.();
    };
    audio.onended = () => {
      if (!fellBack && !isCancelled()) {
        if (activeHtmlAudio === audio) activeHtmlAudio = null;
        onEnd?.();
      }
    };
    audio.onerror = triggerFallback;

    audio.play().catch(triggerFallback);
    return;
  }

  runSpeechFallback();
}

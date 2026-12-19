import type { LangCode } from '../data/langMeta';
import { getLangMeta } from '../data/langMeta';
import { findBestVoice, transliterateIndicToLatin } from './transliterate';

export type ClipKey = 'safe' | 'suspicious' | 'scam' | 'steps';

// Exact bundled natural voice recordings uploaded to /public/assets/aistudio/
export const UPLOADED_AUDIO_CLIPS: Partial<Record<LangCode, Partial<Record<ClipKey, string>>>> = {
  en: {
    safe: '/assets/aistudio/en-safe_cbe0df43.mp3',
    suspicious: '/assets/aistudio/en-suspicious_27d91509.mp3',
    scam: '/assets/aistudio/en-scam_eac1e4d9.mp3',
    steps: '/assets/aistudio/en-steps_2ca204ef.mp3',
  },
  hi: {
    safe: '/assets/aistudio/hi-safe_3a6b11da.mp3',
    suspicious: '/assets/aistudio/hi-suspicious_1ea47504.mp3',
    scam: '/assets/aistudio/hi-scam_9c08ddac.mp3',
    steps: '/assets/aistudio/hi-steps_37ee853a.mp3',
  },
  kn: {
    safe: '/assets/aistudio/kn-safe_8f7bd179.mp3',
    suspicious: '/assets/aistudio/kn-suspicious_076f8851.mp3',
    scam: '/assets/aistudio/kn-scam_1ca12f07.mp3',
    steps: '/assets/aistudio/kn-steps_c3569537.mp3',
  },
};

export function resolveClipUrl(lang: LangCode, clipKey: string): string | null {
  const mapped = UPLOADED_AUDIO_CLIPS[lang]?.[clipKey as ClipKey];
  return mapped ?? null;
}

export function verdictToClipKey(verdict: 'good' | 'warn' | 'bad'): ClipKey {
  if (verdict === 'bad') return 'scam';
  if (verdict === 'warn') return 'suspicious';
  return 'safe';
}

export interface PlayAudioOptions {
  lang: LangCode;
  clipKey?: string;
  clipKeys?: string[];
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
 * Natural local audio playback helper (strictly zero external network calls):
 * 1) Plays bundled uploaded MP3 recordings (/assets/aistudio/*.mp3) sequentially
 *    when available for the selected language (en, hi, kn).
 * 2) Otherwise attempts same-origin /audio/{lang}-{clip}.mp3 if clipKey is provided.
 * 3) Falls back smoothly to window.speechSynthesis (+ offline Indic phonetic fallback).
 */
export function playLocalizedAudio(opts: PlayAudioOptions): void {
  const { lang, clipKey, clipKeys, textChunks, onFallbackNotice, onStart, onEnd, isCancelled } = opts;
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

  // Build list of candidate local clip URLs to play sequentially
  const requestedKeys = clipKeys && clipKeys.length > 0 ? clipKeys : clipKey ? [clipKey] : [];
  const uploadedUrls = requestedKeys
    .map((k) => resolveClipUrl(lang, k))
    .filter((u): u is string => u !== null);

  if (uploadedUrls.length > 0 && typeof Audio !== 'undefined') {
    onStart?.();
    const playUrlAt = (idx: number) => {
      if (isCancelled()) return;
      if (idx >= uploadedUrls.length) {
        activeHtmlAudio = null;
        onEnd?.();
        return;
      }

      const audio = new Audio(uploadedUrls[idx]);
      audio.preload = 'auto';
      activeHtmlAudio = audio;

      let handled = false;
      const failToSpeech = () => {
        if (handled || isCancelled()) return;
        handled = true;
        if (activeHtmlAudio === audio) activeHtmlAudio = null;
        runSpeechFallback();
      };

      audio.onended = () => {
        if (handled || isCancelled()) return;
        handled = true;
        if (activeHtmlAudio === audio) activeHtmlAudio = null;
        playUrlAt(idx + 1);
      };
      audio.onerror = failToSpeech;

      audio.play().catch(failToSpeech);
    };

    playUrlAt(0);
    return;
  }

  // Secondary check: same-origin /audio/{lang}-{clip}.mp3 for future language packs
  if (clipKey && typeof Audio !== 'undefined') {
    const audio = new Audio(`/audio/${lang}-${clipKey}.mp3`);
    audio.preload = 'auto';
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

import { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Cpu,
  Globe,
  LocateFixed,
  Lock,
  MessageSquareText,
  Moon,
  ScanSearch,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { AskTab } from './components/AskTab';
import { EvalTab } from './components/EvalTab';
import { GuideTab } from './components/GuideTab';
import { LanguageGate } from './components/LanguageGate';
import { ScanTab } from './components/ScanTab';
import {
  LANG_OPTIONS,
  TRANSLATIONS,
  getLangMeta,
  isValidLangCode,
  type LangCode,
} from './data/i18n';
import type { PresetId } from './data/presets';
import { analyzeMessage, type ScanResult } from './engine/analyzer';
import type { RegionDetectionResult } from './engine/regionLang';

type TabId = 'scan' | 'ask' | 'eval' | 'guide';
type ThemeMode = 'dark' | 'light';

// Strictly stores ONLY the selected language code (e.g. "kn") — never coordinates or message text.
const LANG_STORAGE_KEY = 'loanguard_lang';

function readSavedLang(): LangCode | null {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return isValidLangCode(saved) ? saved : null;
  } catch {
    return null;
  }
}

function saveLangCode(code: LangCode): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, code);
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [initialSaved] = useState<LangCode | null>(() => readSavedLang());
  const [lang, setLang] = useState<LangCode>(initialSaved ?? 'en');
  const [showGate, setShowGate] = useState<boolean>(initialSaved === null);
  const [gateMode, setGateMode] = useState<'first-load' | 'reopen'>(
    initialSaved === null ? 'first-load' : 'reopen'
  );
  const [gateInitialStep, setGateInitialStep] = useState<'permission' | 'manual'>('permission');
  const [detectBanner, setDetectBanner] = useState<RegionDetectionResult | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('scan');
  const [message, setMessage] = useState<string>('');
  const [activePreset, setActivePreset] = useState<PresetId | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  const t = TRANSLATIONS[lang];
  const currentLangOption = getLangMeta(lang);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
  }, [lang]);

  const applyLanguage = (code: LangCode, detected?: RegionDetectionResult) => {
    setLang(code);
    saveLangCode(code);
    setShowGate(false);
    setDetectBanner(detected ?? null);
  };

  const handleOpenPicker = () => {
    setGateMode('reopen');
    setGateInitialStep('manual');
    setShowGate(true);
  };

  const handleCheck = (overrideText?: string) => {
    const target = (overrideText ?? message).trim();
    if (!target) {
      setResult(null);
      return;
    }
    const scanOut = analyzeMessage(target);
    setResult(scanOut);
  };

  const handleSelectPreset = (id: PresetId, text: string) => {
    setActivePreset(id);
    setMessage(text);
    const scanOut = analyzeMessage(text);
    setResult(scanOut);
  };

  const handleMessageChange = (val: string) => {
    setActivePreset(null);
    setMessage(val);
    if (!val.trim()) {
      setResult(null);
    }
  };

  const handleClear = () => {
    setMessage('');
    setActivePreset(null);
    setResult(null);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--fg)' }}>
      {/* First-Load Auto-Detector / Reopenable Manual Language Picker */}
      {showGate && (
        <LanguageGate
          mode={gateMode}
          initialStep={gateInitialStep}
          currentLang={lang}
          onSelectLanguage={applyLanguage}
          onClose={gateMode === 'reopen' ? () => setShowGate(false) : undefined}
        />
      )}

      {/* Slim Top Privacy Notice Banner */}
      <div className="notice-banner" role="note">
        <div className="notice-banner-inner">
          <Lock size={12} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{t.privacyBanner}</span>
        </div>
      </div>

      <div className="shell">
        {/* Top Header Bar */}
        <header className="app-header">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <Shield size={16} />
            </span>
            <span>LoanGuard</span>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="lang-open-btn"
              onClick={handleOpenPicker}
              aria-label={`Change language (${currentLangOption.englishName})`}
            >
              <Globe size={14} aria-hidden="true" />
              <span>{currentLangOption.nativeLabel}</span>
            </button>

            <button
              type="button"
              className="theme-toggle"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
            >
              {theme === 'dark' ? (
                <Sun size={15} aria-hidden="true" />
              ) : (
                <Moon size={15} aria-hidden="true" />
              )}
              <span>{theme === 'dark' ? t.themeToLight : t.themeToDark}</span>
            </button>
          </div>
        </header>

        {/* Auto-detected language confirmation (no coordinates displayed or stored) */}
        {detectBanner && (
          <div className="detect-banner" role="status">
            <span className="detect-banner-text">
              <LocateFixed
                size={14}
                aria-hidden="true"
                style={{ color: 'var(--accent)', flexShrink: 0 }}
              />
              <span>
                {detectBanner.matched
                  ? `Auto-selected ${currentLangOption.nativeLabel} (${currentLangOption.englishName}) for ${detectBanner.regionLabel} on-device. Coordinates were discarded.`
                  : `Set to ${currentLangOption.nativeLabel} as fallback. You can switch languages anytime.`}
              </span>
            </span>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ minHeight: 32, padding: '0 8px' }}
              onClick={() => setDetectBanner(null)}
              aria-label="Dismiss notice"
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Dot-Grid Hero Section */}
        <section className="hero">
          <div className="hero-kicker">
            <span>{t.heroKicker}</span>
          </div>
          <h1>
            {t.heroTitle}
            <span className="cursor-block" aria-hidden="true" />
          </h1>
          <p className="hero-sub">{t.heroSub}</p>
        </section>

        {/* 10-Language Segmented Switcher Grid */}
        <nav className="lang-bar" role="group" aria-label="Language switcher">
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              className={`lang-btn ${lang === opt.code ? 'active' : ''}`}
              aria-pressed={lang === opt.code}
              title={opt.englishName}
              onClick={() => {
                setLang(opt.code);
                saveLangCode(opt.code);
                setDetectBanner(null);
              }}
            >
              {opt.nativeLabel}
            </button>
          ))}
        </nav>

        {/* Active Tab Content */}
        <main>
          {activeTab === 'scan' && (
            <ScanTab
              lang={lang}
              t={t}
              message={message}
              activePreset={activePreset}
              result={result}
              onMessageChange={handleMessageChange}
              onSelectPreset={handleSelectPreset}
              onCheck={handleCheck}
              onClear={handleClear}
              onOpenGuide={() => {
                setActiveTab('guide');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'ask' && <AskTab lang={lang} />}

          {activeTab === 'eval' && <EvalTab t={t} />}

          {activeTab === 'guide' && <GuideTab t={t} />}
        </main>
      </div>

      {/* Fixed Bottom Navigation Bar */}
      <nav className="bottom-nav" role="tablist" aria-label="Main navigation">
        <div className="bottom-nav-inner">
          <button
            id="tab-scan"
            type="button"
            role="tab"
            aria-selected={activeTab === 'scan'}
            aria-controls="panel-scan"
            className={`nav-tab ${activeTab === 'scan' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('scan');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <ScanSearch size={18} aria-hidden="true" />
            <span>{t.tabs.scan}</span>
          </button>

          <button
            id="tab-ask"
            type="button"
            role="tab"
            aria-selected={activeTab === 'ask'}
            aria-controls="panel-ask"
            className={`nav-tab ${activeTab === 'ask' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('ask');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <MessageSquareText size={18} aria-hidden="true" />
            <span>{t.tabs.ask}</span>
          </button>

          <button
            id="tab-eval"
            type="button"
            role="tab"
            aria-selected={activeTab === 'eval'}
            aria-controls="panel-eval"
            className={`nav-tab ${activeTab === 'eval' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('eval');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <Cpu size={18} aria-hidden="true" />
            <span>{t.tabs.eval}</span>
          </button>

          <button
            id="tab-guide"
            type="button"
            role="tab"
            aria-selected={activeTab === 'guide'}
            aria-controls="panel-guide"
            className={`nav-tab ${activeTab === 'guide' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('guide');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <BookOpenCheck size={18} aria-hidden="true" />
            <span>{t.tabs.guide}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

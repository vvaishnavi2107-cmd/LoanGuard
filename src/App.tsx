import { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Globe,
  Home,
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
import { GlassMaskBackground } from './components/GlassMaskBackground';
import { GuideTab } from './components/GuideTab';
import { HomeTab } from './components/HomeTab';
import { LanguageGate } from './components/LanguageGate';
import { ScanTab, type ScanPage } from './components/ScanTab';
import {
  TRANSLATIONS,
  getLangMeta,
  isValidLangCode,
  type LangCode,
} from './data/i18n';
import type { PresetId } from './data/presets';
import { SCAN_FLOW_COPY } from './data/scanFlowCopy';
import { analyzeMessage, type ScanResult } from './engine/analyzer';
import type { RegionDetectionResult } from './engine/regionLang';

type TabId = 'home' | 'scan' | 'ask' | 'guide';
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
  // Show the Home page FIRST, then open the language permission/picker overlay after a brief moment
  const [showGate, setShowGate] = useState<boolean>(false);
  const [gateMode, setGateMode] = useState<'first-load' | 'reopen'>(
    initialSaved === null ? 'first-load' : 'reopen'
  );
  const [gateInitialStep, setGateInitialStep] = useState<'permission' | 'manual'>('permission');
  const [detectBanner, setDetectBanner] = useState<RegionDetectionResult | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [scanPage, setScanPage] = useState<ScanPage>('check');
  const [message, setMessage] = useState<string>('');
  const [activePreset, setActivePreset] = useState<PresetId | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  const t = TRANSLATIONS[lang];
  const flow = SCAN_FLOW_COPY[lang];
  const currentLangOption = getLangMeta(lang);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
  }, [lang]);

  // Brief delay so the first page (Home with 3D Shield hero) paints visibly BEFORE asking language
  useEffect(() => {
    if (initialSaved !== null) return;
    const timer = window.setTimeout(() => {
      setShowGate(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [initialSaved]);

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
    setScanPage('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Presets fill the input box ONLY — risk score appears strictly after user clicks "Check message"
  const handleSelectPreset = (id: PresetId, text: string) => {
    setActivePreset(id);
    setMessage(text);
    setResult(null);
  };

  const handleMessageChange = (val: string) => {
    setActivePreset(null);
    setMessage(val);
    setResult(null);
  };

  const handleClear = () => {
    setMessage('');
    setActivePreset(null);
    setResult(null);
    setScanPage('check');
  };

  const goToTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openScanAt = (page: 'check' | 'sandbox') => {
    setScanPage(page);
    setActiveTab('scan');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--fg)', position: 'relative' }}>
      {/* Pure Obsidian Caustic Light Pool + Translucent Rotating 3D Glass Human Mask */}
      <div className="ambient-glass-bg" aria-hidden="true" />
      <GlassMaskBackground theme={theme} />

      {/* First-Load Auto-Detector (shown after Home page paints) / Reopenable Manual Language Picker */}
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
          <button
            type="button"
            className="brand brand-btn"
            onClick={() => goToTab('home')}
            aria-label="LoanGuard Home"
          >
            <span className="brand-mark" aria-hidden="true">
              <Shield size={16} />
            </span>
            <span>LoanGuard</span>
          </button>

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

        {/* Active Tab Content */}
        <main>
          {activeTab === 'home' && (
            <HomeTab
              theme={theme}
              lang={lang}
              t={t}
              onOpenScan={openScanAt}
            />
          )}

          {activeTab === 'scan' && (
            <ScanTab
              lang={lang}
              t={t}
              scanPage={scanPage}
              onScanPageChange={setScanPage}
              message={message}
              activePreset={activePreset}
              result={result}
              onMessageChange={handleMessageChange}
              onSelectPreset={handleSelectPreset}
              onCheck={handleCheck}
              onClear={handleClear}
              onOpenGuide={() => goToTab('guide')}
            />
          )}

          {activeTab === 'ask' && <AskTab lang={lang} />}

          {activeTab === 'guide' && <GuideTab lang={lang} t={t} />}
        </main>
      </div>

      {/* Fixed Bottom Navigation Bar (5 tabs: Home, Scan, Ask, Eval, Guide) */}
      <nav className="bottom-nav" role="tablist" aria-label="Main navigation">
        <div className="bottom-nav-inner">
          <button
            id="tab-home"
            type="button"
            role="tab"
            aria-selected={activeTab === 'home'}
            aria-controls="panel-home"
            className={`nav-tab ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => goToTab('home')}
          >
            <Home size={18} aria-hidden="true" />
            <span>{flow.homeTab}</span>
          </button>

          <button
            id="tab-scan"
            type="button"
            role="tab"
            aria-selected={activeTab === 'scan'}
            aria-controls="panel-scan"
            className={`nav-tab ${activeTab === 'scan' ? 'active' : ''}`}
            onClick={() => goToTab('scan')}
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
            onClick={() => goToTab('ask')}
          >
            <MessageSquareText size={18} aria-hidden="true" />
            <span>{t.tabs.ask}</span>
          </button>

          <button
            id="tab-guide"
            type="button"
            role="tab"
            aria-selected={activeTab === 'guide'}
            aria-controls="panel-guide"
            className={`nav-tab ${activeTab === 'guide' ? 'active' : ''}`}
            onClick={() => goToTab('guide')}
          >
            <BookOpenCheck size={18} aria-hidden="true" />
            <span>{t.tabs.guide}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

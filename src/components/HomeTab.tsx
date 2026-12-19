import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  MessageSquareText,
  ScanSearch,
  ShieldQuestion,
} from 'lucide-react';
import type { LangCode, Translation } from '../data/i18n';
import { HOW_TO_USE_COPY } from '../data/howToUseCopy';
import { SCAN_FLOW_COPY } from '../data/scanFlowCopy';
import { HeroShield3D } from './HeroShield3D';
import { TiltSurface } from './TiltSurface';

interface HomeTabProps {
  theme: 'dark' | 'light';
  lang: LangCode;
  t: Translation;
  onOpenScan: (page: 'check' | 'sandbox') => void;
  onOpenTab: (tab: 'ask' | 'guide') => void;
}

export function HomeTab({
  theme,
  lang,
  t,
  onOpenScan,
  onOpenTab,
}: HomeTabProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const flow = SCAN_FLOW_COPY[lang];
  const howTo = HOW_TO_USE_COPY[lang];

  // Subtle GPU-accelerated scroll parallax separating hero dot-grid, 3D shield, and text layers
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    let ticking = false;
    const applyScroll = () => {
      const y = Math.min(window.scrollY, 520);
      heroEl.style.setProperty('--dots-shift', `${(y * 0.14).toFixed(1)}px`);
      heroEl.style.setProperty('--shield-shift', `${(y * -0.09).toFixed(1)}px`);
      heroEl.style.setProperty('--content-shift', `${(y * 0.04).toFixed(1)}px`);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(applyScroll);
      }
    };

    applyScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const cards = [
    {
      id: 'scan',
      title: flow.homeScanTitle,
      desc: flow.homeScanDesc,
      Icon: ScanSearch,
      onClick: () => onOpenScan('check'),
      accent: true,
    },
    {
      id: 'sandbox',
      title: flow.homeSandboxTitle,
      desc: flow.homeSandboxDesc,
      Icon: ShieldQuestion,
      onClick: () => onOpenScan('sandbox'),
      accent: false,
    },
    {
      id: 'ask',
      title: flow.homeAskTitle,
      desc: flow.homeAskDesc,
      Icon: MessageSquareText,
      onClick: () => onOpenTab('ask'),
      accent: false,
    },
    {
      id: 'guide',
      title: flow.homeGuideTitle,
      desc: flow.homeGuideDesc,
      Icon: BookOpenCheck,
      onClick: () => onOpenTab('guide'),
      accent: false,
    },
  ];

  return (
    <div id="panel-home" role="tabpanel" aria-labelledby="tab-home">
      {/* Layered Dot-Grid Hero Section with Floating 3D Glass Shield Monolith */}
      <section ref={heroRef} className="hero dots hero-3d">
        <div className="hero-dots-layer" aria-hidden="true" />
        <div className="hero-shield-layer" aria-hidden="true">
          <HeroShield3D theme={theme} />
        </div>
        <div className="hero-content">
          <div className="hero-kicker">
            <span>{t.heroKicker}</span>
          </div>
          <h1>{t.heroTitle}</h1>
          <p className="hero-sub">{t.heroSub}</p>
          <div className="hero-cta-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenScan('check')}
            >
              <ScanSearch size={15} aria-hidden="true" />
              <span>{flow.homeScanTitle}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onOpenScan('sandbox')}
            >
              <ShieldQuestion size={15} aria-hidden="true" />
              <span>{flow.homeSandboxTitle}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Compact How to Use This Tool Section */}
      <section className="card howto-card" aria-labelledby="howto-heading">
        <span id="howto-heading" className="section-label" style={{ marginBottom: 12 }}>
          {howTo.heading}
        </span>
        <ol className="howto-grid">
          {howTo.steps.map((step) => (
            <li key={step.num} className="howto-step">
              <span className="howto-num" aria-hidden="true">
                {step.num}
              </span>
              <div className="howto-copy">
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 2x2 Frosted Glass Quick-Action Grid */}
      <section className="home-grid" aria-label="Main features">
        {cards.map(({ id, title, desc, Icon, onClick, accent }) => (
          <TiltSurface
            key={id}
            as="div"
            className={`home-tile card-tilt-shell ${accent ? 'featured' : ''}`}
            maxTilt={3.8}
          >
            <button type="button" className="home-tile-btn" onClick={onClick}>
              <div className="home-tile-head">
                <span className="home-tile-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <ArrowRight size={15} aria-hidden="true" className="home-tile-arrow" />
              </div>
              <h3>{title}</h3>
              <p>{desc}</p>
            </button>
          </TiltSurface>
        ))}
      </section>
    </div>
  );
}

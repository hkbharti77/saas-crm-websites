import React, { useEffect, useState, useRef, useCallback, Suspense, lazy, Component } from 'react';
import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Header from './components/Header';
import Footer from './components/Footer';
import NewYearAnnouncement from './components/NewYearAnnouncement';
import NewYearPopup from './components/NewYearPopup';
import EnterpriseBackground from './components/EnterpriseBackground';
import CookieConsentBanner from './components/CookieConsentBanner';
import Home from './pages/Home';
import { ThemeProvider } from './context/ThemeContext';
import RouteProgressBar, { RouteSuspenseFallback } from './components/transitions/RouteProgressBar';
import { pageTransitionVariants, createPageTransitionVariants } from './lib/motion.config';
import { prefetchAllIdleRoutes } from './utils/routePrefetch';

const PolicyPage = lazy(() => import('./pages/PolicyPage'));
const TermsConditions = lazy(() => import('./pages/TermsConditions'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const BlogSearch = lazy(() => import('./pages/BlogSearch'));
const SEOLandingPage = lazy(() => import('./pages/SEOLandingPage'));
const Documentation = lazy(() => import('./pages/Documentation'));
const WhatsAppCoexistencePage = lazy(() => import('./pages/WhatsAppCoexistencePage'));
const SalesAutomationPage = lazy(() => import('./pages/SalesAutomationPage'));
const AIChatbotsPage = lazy(() => import('./pages/AIChatbotsPage'));
const WhatsAppCallingAgentPage = lazy(() => import('./pages/WhatsAppCallingAgentPage'));
const CrmDevelopmentPage = lazy(() => import('./pages/CrmDevelopmentPage'));
const HrmsDevelopmentPage = lazy(() => import('./pages/HrmsDevelopmentPage'));
const NotFound = lazy(() => import('./pages/NotFound'));
const CategoryPage = lazy(() => import('./pages/CategoryPage'));
const About = lazy(() => import('./pages/About'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const PlanDetailPage = lazy(() => import('./pages/PlanDetailPage'));
const Security = lazy(() => import('./pages/Security'));
const Unsubscribe = lazy(() => import('./pages/Unsubscribe'));
const TelegramBotRedirect = lazy(() => import('./pages/TelegramBotRedirect'));
const IvrSolutionsPage = lazy(() => import('./pages/IvrSolutionsPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));

// New high-value SEO, AEO & resource pages
const WhatsAppCatalogCrmPage = lazy(() => import('./pages/WhatsAppCatalogCrmPage'));
const WhatsAppPricingCalculatorPage = lazy(() => import('./pages/WhatsAppPricingCalculatorPage'));
const CrmMigrationGuidePage = lazy(() => import('./pages/CrmMigrationGuidePage'));
const ResourcesHubPage = lazy(() => import('./pages/ResourcesHubPage'));
const VoiceAiLatencyBenchmarkPage = lazy(() => import('./pages/VoiceAiLatencyBenchmarkPage'));
const SipArchitectureGuidePage = lazy(() => import('./pages/SipArchitectureGuidePage'));
const VoiceAiInfrastructurePage = lazy(() => import('./pages/VoiceAiInfrastructurePage'));
const McpToolCallingGuidePage = lazy(() => import('./pages/McpToolCallingGuidePage'));
const WhereToFindUsPage = lazy(() => import('./pages/WhereToFindUsPage'));
const AeoVisibilityDashboard = lazy(() => import('./pages/AeoVisibilityDashboard'));
const CompareHubPage = lazy(() => import('./pages/CompareHubPage'));
const ComparisonDetailPage = lazy(() => import('./pages/ComparisonDetailPage'));
import { WHATSAPP_CRM_COMPARISON, CUSTOM_CRM_COMPARISON } from './config/comparisonsConfig';

import './App.css';
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { useGAPageViews, sanitizeUrlPath } from './hooks/useGAPageViews';
import { getConsentCapabilities } from './utils/privacyConsent.js';

const DemoModal = lazy(() => import('./components/DemoModal'));
// Lazy: pulls react-phone-number-input (~210KB) — only loaded when the modal is actually opened
const ContactModal = lazy(() => import('./components/ContactModal'));
import MobileStickyCTA from './components/MobileStickyCTA';
import TelegramBotWidget from './components/TelegramBotWidget';
import WhatsappBotWidget from './components/WhatsappBotWidget';

class ChunkErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    const isChunkLoadFailed =
      error?.message?.match(/Failed to fetch dynamically imported module|Importing a module script failed/i) ||
      error?.name === 'ChunkLoadError';
    if (isChunkLoadFailed) {
      try {
        const reloadKey = 'gyanvaniai_chunk_reload_once';
        if (!sessionStorage.getItem(reloadKey)) {
          sessionStorage.setItem(reloadKey, '1');
          window.location.reload();
        }
      } catch {
        window.location.reload();
      }
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', padding: '2rem' }}>
          <h2>Loading new updates...</h2>
          <p style={{ color: 'var(--text-muted)' }}>We are refreshing the application to serve you the latest version.</p>
          <button onClick={() => window.location.reload()} style={{ marginTop: '1rem', padding: '0.5rem 1rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Refresh Manually</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  useGAPageViews();

  // Prefetch lazy page chunks during browser idle time so navigations are instant
  useEffect(() => {
    prefetchAllIdleRoutes();
  }, []);

  // Vercel Analytics: Data-minimization middleware enforcing consent, environment & URL sanitization
  const handleVercelBeforeSend = (event) => {
    if (!getConsentCapabilities().canTrackAnalytics) return null;
    if (!event || !event.url) return event;
    try {
      const urlObj = new URL(event.url, window.location.origin);
      const safePath = sanitizeUrlPath(urlObj.pathname, urlObj.search);
      return {
        ...event,
        url: `${urlObj.origin}${safePath}`,
      };
    } catch {
      return event;
    }
  };
  const location = useLocation();
  const navigate = useNavigate();
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const [isLiveDemoOpen, setIsLiveDemoOpen] = useState(false);
  const [modalPrefill, setModalPrefill] = useState('');
  const [modalInquiryType, setModalInquiryType] = useState('');
  const [modalSource, setModalSource] = useState('');
  const [modalPlanName, setModalPlanName] = useState('');
  const [modalBillingCycle, setModalBillingCycle] = useState('');
  const [liveDemoSource, setLiveDemoSource] = useState('unknown');
  const hasTriggeredRef = useRef({});
  const lastUrlTriggerRef = useRef('');
  const isLiveDemoOpenRef = useRef(false);

  // DPDP Act 2023 / GDPR / GPC Gating: Only mount Vercel Analytics & Speed Insights on approved production host with affirmative Analytics consent
  const [hasAnalyticsConsent, setHasAnalyticsConsent] = useState(() => {
    if (typeof window === 'undefined') return false;
    return getConsentCapabilities().canTrackAnalytics;
  });

  useEffect(() => {
    const handleConsentUpdate = () => {
      setHasAnalyticsConsent(getConsentCapabilities().canTrackAnalytics);
    };
    handleConsentUpdate();
    window.addEventListener('cookie-consent-updated', handleConsentUpdate);
    return () => window.removeEventListener('cookie-consent-updated', handleConsentUpdate);
  }, [location.pathname]);

  // Canonical host enforcement: redirect old domain or non-www to canonical https://www.gyanvaniai.com
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location) {
      const hostname = window.location.hostname;
      if (hostname === 'gyanvaniai.online' || hostname === 'www.gyanvaniai.online' || hostname === 'gyanvaniai.com') {
        window.location.replace(`https://www.gyanvaniai.com${window.location.pathname}${window.location.search}${window.location.hash}`);
      }
    }
  }, []);

  // Handle /#contact popup-only mode on the landing page, plus smooth hash scrolling for other section anchors
  useEffect(() => {
    const isContactHashOnHome = location.pathname === '/' && location.hash === '#contact';
    const triggerKey = `${location.key}|${location.pathname}|${location.search}|${location.hash}`;
    const alreadyHandledTrigger = lastUrlTriggerRef.current === triggerKey;

    if (isContactHashOnHome) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      if (!alreadyHandledTrigger) {
        hasTriggeredRef.current['/'] = true;
        import('./components/ContactModal').catch(() => {});
        const modalTimer = setTimeout(() => {
          lastUrlTriggerRef.current = triggerKey;
          setModalSource('hash_contact');
          setIsDemoModalOpen(true);
        }, 0);
        return () => clearTimeout(modalTimer);
      }
      return undefined;
    }

    const targetId = location.hash ? location.hash.replace('#', '') : '';
    if (!targetId) return undefined;

    let cancelled = false;
    let pollTimer = null;
    let observer = null;

    const scrollToTarget = () => {
      if (cancelled) return false;
      const element = document.getElementById(targetId);
      if (!element) return false;
      setTimeout(() => {
        if (!cancelled) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
      return true;
    };

    if (!scrollToTarget()) {
      const startedAt = Date.now();
      const tryResolve = () => {
        if (cancelled) return;
        if (scrollToTarget()) {
          if (observer) observer.disconnect();
          if (pollTimer) clearInterval(pollTimer);
          return;
        }
        if (Date.now() - startedAt > 4000) {
          if (observer) observer.disconnect();
          if (pollTimer) clearInterval(pollTimer);
        }
      };

      observer = new MutationObserver(tryResolve);
      observer.observe(document.body, { childList: true, subtree: true });
      pollTimer = setInterval(tryResolve, 60);
    }

    return () => {
      cancelled = true;
      if (observer) observer.disconnect();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [location.key, location.pathname, location.search, location.hash]);

  // Auto-open Book a Demo modal when user scrolls past 75% on any page
  useEffect(() => {
    // Exclude admin, internal SEO telemetry, unsubscribe, and blog pages
    if (
      location.pathname.startsWith('/admin') ||
      location.pathname.startsWith('/seo/') ||
      location.pathname.startsWith('/unsubscribe') ||
      location.pathname.startsWith('/blog')
    ) return;

    const currentPath = location.pathname;

    let ticking = false;

    const handleScroll = () => {
      if (hasTriggeredRef.current[currentPath]) return;

      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollTop = window.scrollY || document.documentElement.scrollTop;
          const docHeight =
            document.documentElement.scrollHeight -
            document.documentElement.clientHeight;

          if (docHeight > 100) {
            const scrollPct = (scrollTop / docHeight) * 100;

            if (scrollPct >= 75) {
              hasTriggeredRef.current[currentPath] = true;
              const sessionKey = `demo_modal_75_${currentPath}`;
              if (!sessionStorage.getItem(sessionKey)) {
                sessionStorage.setItem(sessionKey, 'true');
                setModalSource('scroll_75_auto');
                setIsDemoModalOpen(true);
              }
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  // Global listener for custom demo modal triggers
  useEffect(() => {
    const handleCustomOpen = (e) => {
      if (e?.detail?.prefill) {
        setModalPrefill(e.detail.prefill);
      } else if (e?.detail?.prefillMessage) {
        setModalPrefill(e.detail.prefillMessage);
      } else {
        setModalPrefill('');
      }
      setModalInquiryType(e?.detail?.inquiryType || '');
      setModalSource(e?.detail?.source || 'website_connect_modal');
      setModalPlanName(e?.detail?.planName || '');
      setModalBillingCycle(e?.detail?.billingCycle || '');
      setIsDemoModalOpen(true);
    };

    const handleLiveDemoOpen = (e) => {
      if (isLiveDemoOpenRef.current) return;
      isLiveDemoOpenRef.current = true;
      setLiveDemoSource(e?.detail?.source || 'unknown');
      setIsLiveDemoOpen(true);
    };

    window.addEventListener('open-demo-modal', handleCustomOpen);
    window.addEventListener('open-live-demo', handleLiveDemoOpen);
    return () => {
      window.removeEventListener('open-demo-modal', handleCustomOpen);
      window.removeEventListener('open-live-demo', handleLiveDemoOpen);
    };
  }, []);

  const prefersReducedMotion = useReducedMotion();
  const routeVariants = prefersReducedMotion
    ? createPageTransitionVariants(true)
    : pageTransitionVariants;

  const handleRouteExitComplete = useCallback(() => {
    if (!window.location.hash || window.location.hash === '#contact') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, []);

  const handleRouteAnimationComplete = useCallback(() => {}, []);

  return (
    <ThemeProvider>
      <div className="app-container">
        <RouteProgressBar />
        <EnterpriseBackground />
        <NewYearAnnouncement />
        <Header />
        <main>
          <ChunkErrorBoundary>
            <div className="page-transition-viewport">
              <AnimatePresence
                mode="wait"
                initial={false}
                onExitComplete={handleRouteExitComplete}
              >
                <motion.div
                  key={location.pathname}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  variants={routeVariants}
                  onAnimationComplete={handleRouteAnimationComplete}
                  className="page-transition-wrapper"
                >
                  <Suspense fallback={<RouteSuspenseFallback />}>
                    <Routes location={location}>
                      <Route path="/" element={<Home />} />
                  <Route path="/blog" element={<Blog />} />
                  <Route path="/blog/search" element={<BlogSearch />} />
                  <Route path="/blog/:id" element={<BlogPost />} />
                  <Route path="/category/:slug" element={<CategoryPage />} />
                  <Route path="/services/whatsapp-coexistence" element={<WhatsAppCoexistencePage />} />
                  <Route path="/services/sales-automation" element={<SalesAutomationPage />} />
                  <Route path="/services/ai-chatbots" element={<AIChatbotsPage />} />
                  <Route path="/services/whatsapp-calling-agent" element={<WhatsAppCallingAgentPage />} />
                  <Route path="/services/crm-development" element={<CrmDevelopmentPage />} />
                  <Route path="/services/hrms-development" element={<HrmsDevelopmentPage />} />
                  <Route path="/services/whatsapp-calling-agent-bots" element={<Navigate to="/services/whatsapp-calling-agent" replace />} />
                  <Route path="/services/ivr-solutions" element={<IvrSolutionsPage />} />
                  <Route path="/industries/legal" element={<LegalPage />} />
                  
                  {/* Specialized Commercial & Tool Pages */}
                  <Route path="/services/whatsapp-catalog-crm" element={<WhatsAppCatalogCrmPage />} />
                  <Route path="/tools/whatsapp-pricing-calculator" element={<WhatsAppPricingCalculatorPage />} />

                  {/* Public Comparison Hub & Head-to-Head Pages */}
                  <Route path="/compare" element={<CompareHubPage />} />
                  <Route
                    path="/compare/wati-vs-respond-io-vs-gyanvaniai"
                    element={<ComparisonDetailPage comparison={WHATSAPP_CRM_COMPARISON} />}
                  />
                  <Route
                    path="/compare/custom-ai-crm-vs-off-the-shelf"
                    element={<ComparisonDetailPage comparison={CUSTOM_CRM_COMPARISON} />}
                  />
                  <Route path="/compare/*" element={<Navigate to="/compare" replace />} />

                  {/* Guides & Resources */}
                  <Route path="/resources" element={<ResourcesHubPage />} />
                  <Route path="/guides/crm-migration" element={<CrmMigrationGuidePage />} />
                  <Route path="/resources/voice-ai-latency-benchmark" element={<VoiceAiLatencyBenchmarkPage />} />
                  <Route path="/resources/sip-architecture" element={<SipArchitectureGuidePage />} />
                  <Route path="/resources/voice-ai-infrastructure" element={<VoiceAiInfrastructurePage />} />
                  <Route path="/resources/mcp-ai-agent-tool-calling" element={<McpToolCallingGuidePage />} />
                  <Route path="/resources/where-to-find-us" element={<WhereToFindUsPage />} />

                  {/* AEO & Search Visibility Telemetry */}
                  <Route path="/seo/ai-visibility" element={<AeoVisibilityDashboard />} />

                  <Route path="/documentation" element={<Documentation />} />
                  <Route path="/services/:serviceId" element={<SEOLandingPage />} />
                  <Route path="/industries/:industryId" element={<SEOLandingPage />} />
                  <Route path="/privacy" element={<PolicyPage />} />
                  <Route path="/terms" element={<TermsConditions />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/pricing/:planId" element={<PlanDetailPage />} />
                  <Route path="/security" element={<Security />} />
                  <Route path="/unsubscribe" element={<Unsubscribe />} />
                  <Route path="/telegram" element={<TelegramBotRedirect />} />
                  <Route path="/telegram-bot" element={<TelegramBotRedirect />} />
                  <Route path="/bot" element={<TelegramBotRedirect />} />

                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </div>
          </ChunkErrorBoundary>
        </main>
        <Footer />
        <CookieConsentBanner />
        {isDemoModalOpen && (
          <Suspense fallback={null}>
            <ContactModal
              isOpen={isDemoModalOpen}
              onClose={() => {
                setIsDemoModalOpen(false);
                setModalPrefill('');
                setModalInquiryType('');
                setModalSource('');
                setModalPlanName('');
                setModalBillingCycle('');
                lastUrlTriggerRef.current = '';
                if (location.pathname === '/' && location.hash === '#contact') {
                  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                  navigate('/', { replace: true });
                }
              }}
              prefillMessage={modalPrefill}
              prefillInquiryType={modalInquiryType}
              prefillSource={modalSource}
              prefillPlanName={modalPlanName}
              prefillBillingCycle={modalBillingCycle}
            />
          </Suspense>
        )}
        {isLiveDemoOpen && (
          <Suspense fallback={null}>
            <DemoModal
              isOpen={isLiveDemoOpen}
              source={liveDemoSource}
              onClose={() => {
                isLiveDemoOpenRef.current = false;
                setIsLiveDemoOpen(false);
              }}
            />
          </Suspense>
        )}
        <MobileStickyCTA />
        <TelegramBotWidget />
        <WhatsappBotWidget />
        <NewYearPopup />
        {hasAnalyticsConsent && <Analytics beforeSend={handleVercelBeforeSend} />}
        {hasAnalyticsConsent && <SpeedInsights />}
      </div>
    </ThemeProvider>
  );
}

export default App;

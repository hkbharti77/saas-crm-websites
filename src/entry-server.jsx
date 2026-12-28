/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from './context/ThemeContext';
import Header from './components/Header';
import Footer from './components/Footer';
import EnterpriseBackground from './components/EnterpriseBackground';
import CookieConsentBanner from './components/CookieConsentBanner';
import TelegramBotWidget from './components/TelegramBotWidget';
import WhatsappBotWidget from './components/WhatsappBotWidget';

import Home from './pages/Home';
import About from './pages/About';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import PolicyPage from './pages/PolicyPage';
import TermsConditions from './pages/TermsConditions';
import SEOLandingPage from './pages/SEOLandingPage';
import WhatsAppCoexistencePage from './pages/WhatsAppCoexistencePage';
import SalesAutomationPage from './pages/SalesAutomationPage';
import AIChatbotsPage from './pages/AIChatbotsPage';
import WhatsAppCallingAgentPage from './pages/WhatsAppCallingAgentPage';
import CrmDevelopmentPage from './pages/CrmDevelopmentPage';
import BlogSearch from './pages/BlogSearch';
import CategoryPage from './pages/CategoryPage';
import Security from './pages/Security';
import Documentation from './pages/Documentation';
import NotFound from './pages/NotFound';
import PricingPage from './pages/PricingPage';
import PlanDetailPage from './pages/PlanDetailPage';
import HrmsDevelopmentPage from './pages/HrmsDevelopmentPage';
import IvrSolutionsPage from './pages/IvrSolutionsPage';
import LegalPage from './pages/LegalPage';
import Unsubscribe from './pages/Unsubscribe';
import TelegramBotRedirect from './pages/TelegramBotRedirect';

// High-Value Content Roadmap & Authority & AEO Pages
import WhatsAppCatalogCrmPage from './pages/WhatsAppCatalogCrmPage';
import WhatsAppPricingCalculatorPage from './pages/WhatsAppPricingCalculatorPage';
import CrmMigrationGuidePage from './pages/CrmMigrationGuidePage';
import ResourcesHubPage from './pages/ResourcesHubPage';
import VoiceAiLatencyBenchmarkPage from './pages/VoiceAiLatencyBenchmarkPage';
import SipArchitectureGuidePage from './pages/SipArchitectureGuidePage';
import VoiceAiInfrastructurePage from './pages/VoiceAiInfrastructurePage';
import McpToolCallingGuidePage from './pages/McpToolCallingGuidePage';
import WhereToFindUsPage from './pages/WhereToFindUsPage';
import AeoVisibilityDashboard from './pages/AeoVisibilityDashboard';
import CompareHubPage from './pages/CompareHubPage';
import ComparisonDetailPage from './pages/ComparisonDetailPage';
import { WHATSAPP_CRM_COMPARISON, CUSTOM_CRM_COMPARISON } from './config/comparisonsConfig';

function ServerApp() {
  return (
    <ThemeProvider>
      <div className="app-container">
        <EnterpriseBackground />
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/search" element={<BlogSearch />} />
            <Route path="/blog/:id" element={<BlogPost />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/services/whatsapp-coexistence" element={<WhatsAppCoexistencePage />} />
            <Route path="/services/whatsapp-catalog-crm" element={<WhatsAppCatalogCrmPage />} />
            <Route path="/services/sales-automation" element={<SalesAutomationPage />} />
            <Route path="/services/ai-chatbots" element={<AIChatbotsPage />} />
            <Route path="/services/whatsapp-calling-agent" element={<WhatsAppCallingAgentPage />} />
            <Route path="/services/crm-development" element={<CrmDevelopmentPage />} />
            <Route path="/services/hrms-development" element={<HrmsDevelopmentPage />} />
            <Route path="/services/whatsapp-calling-agent-bots" element={<Navigate to="/services/whatsapp-calling-agent" replace />} />
            <Route path="/services/ivr-solutions" element={<IvrSolutionsPage />} />
            <Route path="/industries/legal" element={<LegalPage />} />
            <Route path="/tools/whatsapp-pricing-calculator" element={<WhatsAppPricingCalculatorPage />} />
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
            <Route path="/guides/crm-migration" element={<CrmMigrationGuidePage />} />
            <Route path="/resources" element={<ResourcesHubPage />} />
            <Route path="/resources/voice-ai-latency-benchmark" element={<VoiceAiLatencyBenchmarkPage />} />
            <Route path="/resources/sip-architecture" element={<SipArchitectureGuidePage />} />
            <Route path="/resources/voice-ai-infrastructure" element={<VoiceAiInfrastructurePage />} />
            <Route path="/resources/mcp-ai-agent-tool-calling" element={<McpToolCallingGuidePage />} />
            <Route path="/resources/where-to-find-us" element={<WhereToFindUsPage />} />
            <Route path="/seo/ai-visibility" element={<AeoVisibilityDashboard />} />
            <Route path="/documentation" element={<Documentation />} />
            <Route path="/security" element={<Security />} />
            <Route path="/services/:serviceId" element={<SEOLandingPage />} />
            <Route path="/industries/:industryId" element={<SEOLandingPage />} />
            <Route path="/privacy" element={<PolicyPage />} />
            <Route path="/terms" element={<TermsConditions />} />
            <Route path="/about" element={<About />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/pricing/:planId" element={<PlanDetailPage />} />
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            <Route path="/telegram" element={<TelegramBotRedirect />} />
            <Route path="/telegram-bot" element={<TelegramBotRedirect />} />
            <Route path="/bot" element={<TelegramBotRedirect />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
        <CookieConsentBanner />
        <TelegramBotWidget />
        <WhatsappBotWidget />
      </div>
    </ThemeProvider>
  );
}

export function render(url, helmetContext = {}) {
  const appHtml = renderToString(
    <HelmetProvider context={helmetContext}>
      <MemoryRouter initialEntries={[url]}>
        <ServerApp />
      </MemoryRouter>
    </HelmetProvider>
  );

  return { appHtml, helmet: helmetContext.helmet };
}

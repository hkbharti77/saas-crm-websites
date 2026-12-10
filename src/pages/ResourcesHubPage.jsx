import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Cpu,
  FileCode2,
  GitBranch,
  MapPin,
  Network,
  Scale,
  Server,
} from 'lucide-react';
import SeoHead from '../components/SeoHead';
import Breadcrumbs from '../components/Breadcrumbs';
import ContactSection from '../components/ContactSection';
import './ResourcesHubPage.css';

const RESOURCE_SECTIONS = [
  {
    category: 'Engineering & Voice AI Architecture',
    items: [
      {
        title: 'SIP Trunking Architecture for Voice AI',
        description:
          'Blueprint for integrating corporate PBX systems, carrier SIP trunks, and WhatsApp voice streams with low-latency speech pipelines.',
        to: '/resources/sip-architecture',
        icon: Network,
      },
      {
        title: 'Voice AI Latency Benchmark',
        description:
          'Breakdown of VAD, streaming STT, LLM inference, and TTS budgets across full-duplex telephony pipelines.',
        to: '/resources/voice-ai-latency-benchmark',
        icon: Cpu,
      },
      {
        title: 'Voice AI Infrastructure Guide',
        description:
          'Production infrastructure patterns for WebSockets, media servers, barge-in handling, and multi-tenant isolation.',
        to: '/resources/voice-ai-infrastructure',
        icon: Server,
      },
      {
        title: 'MCP & AI Agent Tool Calling',
        description:
          'How Gyan VaniAi structures Model Context Protocol schemas and permissioned CRM tool execution.',
        to: '/resources/mcp-ai-agent-tool-calling',
        icon: FileCode2,
      },
    ],
  },
  {
    category: 'Guides, Calculators & Documentation',
    items: [
      {
        title: 'Enterprise CRM Migration Guide',
        description:
          'Step-by-step schema mapping, dual-write validation, and zero-downtime cutover playbook.',
        to: '/guides/crm-migration',
        icon: GitBranch,
      },
      {
        title: 'WhatsApp Conversation Cost Calculator',
        description:
          'Estimate Meta Cloud API conversation charges across Marketing, Utility, Authentication, and Service categories.',
        to: '/tools/whatsapp-pricing-calculator',
        icon: Calculator,
      },
      {
        title: 'Platform Documentation',
        description:
          'Setup guides for WhatsApp Coexistence, RAG knowledge bases, webhooks, and CRM modules.',
        to: '/documentation',
        icon: BookOpen,
      },
      {
        title: 'Platform Comparisons Hub',
        description:
          'Side-by-side comparisons against Wati, Respond.io, AiSensy, HubSpot, Salesforce, and Zoho CRM.',
        to: '/compare',
        icon: Scale,
      },
    ],
  },
  {
    category: 'Company & Brand Verification',
    items: [
      {
        title: 'Where to Find Gyan VaniAi',
        description:
          'Official website, Google Maps listing, GitHub organization, LinkedIn corporate profile, and direct support contacts.',
        to: '/resources/where-to-find-us',
        icon: MapPin,
      },
      {
        title: 'Engineering & AI Blog',
        description:
          'Deep-dive technical articles on multi-agent orchestration, tenant-isolated RAG, and WhatsApp Cloud API workflows.',
        to: '/blog',
        icon: BookOpen,
      },
    ],
  },
];

export default function ResourcesHubPage() {
  const canonicalUrl = 'https://www.gyanvaniai.com/resources';

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${canonicalUrl}#collection`,
    name: 'Engineering Resources, Architecture Guides & Calculators | Gyan VaniAi',
    url: canonicalUrl,
    description:
      'Central directory of Gyan VaniAi technical guides, Voice AI latency benchmarks, SIP architecture blueprints, CRM migration playbooks, and official brand channels.',
    publisher: { '@id': 'https://www.gyanvaniai.com/#organization' },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: RESOURCE_SECTIONS.flatMap((section) => section.items).map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.title,
        url: `https://www.gyanvaniai.com${item.to}`,
      })),
    },
  };

  return (
    <div className="resources-hub-page">
      <SeoHead
        title="Engineering Resources, Guides & Tools | Gyan VaniAi"
        description="Explore Gyan VaniAi engineering blueprints, Voice AI benchmarks, SIP architecture guides, WhatsApp cost calculator, documentation, and verified company links."
        canonical={canonicalUrl}
        schema={collectionSchema}
      />

      <div className="resources-hub-container">
        <Breadcrumbs />

        <header className="resources-hub-hero">
          <p className="resources-hub-eyebrow">Technical Library &amp; Tools</p>
          <h1 className="resources-hub-title">Engineering Resources &amp; Architecture Guides</h1>
          <p className="resources-hub-subtitle">
            Browse production blueprints for Voice AI telephony, SIP trunking, RAG pipelines, CRM migrations, Meta WhatsApp pricing tools, and verified brand channels.
          </p>
        </header>

        <div className="resources-hub-sections">
          {RESOURCE_SECTIONS.map((section) => (
            <section key={section.category} className="resources-hub-section">
              <h2 className="resources-hub-section-title">{section.category}</h2>
              <div className="resources-hub-grid">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link key={item.to} to={item.to} className="resources-hub-card">
                      <div className="resources-hub-card-icon">
                        <Icon size={20} aria-hidden="true" />
                      </div>
                      <h3 className="resources-hub-card-title">{item.title}</h3>
                      <p className="resources-hub-card-desc">{item.description}</p>
                      <span className="resources-hub-card-link">
                        <span>Explore resource</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      <ContactSection />
    </div>
  );
}

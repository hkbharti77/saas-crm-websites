import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import SeoHead from '../components/SeoHead';
import { 
  ArrowRight, 
  RefreshCw, 
  Zap, 
  Users, 
  Bot, 
  Send, 
  Layers, 
  ShieldCheck, 
  Smartphone,
  ChevronDown,
  HelpCircle,
  GitFork,
  Lock,
  Radio,
  TrendingUp,
  Cpu
} from 'lucide-react';
import Card3DTilt from '../components/ui/Card3DTilt';
import AnimatedBeam from '../components/ui/AnimatedBeam';
import BorderBeam from '../components/ui/BorderBeam';
import Ripple from '../components/ui/Ripple';
import NumberTicker from '../components/ui/NumberTicker';
import Particles from '../components/ui/Particles';
import SpotlightCard from '../components/ui/SpotlightCard';
import Meteors from '../components/ui/Meteors';
import MetaInteractiveSandbox from '../components/MetaInteractiveSandbox';
import WhatsAppAdFormatsCarousel from '../components/WhatsAppAdFormatsCarousel';
import { trackBookDemo } from '../utils/analytics';
import { useTheme } from '../context/ThemeContext';
import './WhatsAppCoexistencePage.css';

const coexistenceAiFacts = [
  {
    question: "What is Gyan VaniAi?",
    answer: "An autonomous AI CRM and revenue operations platform engineered to automate customer acquisition, sales pipelines, and multi-agent support over WhatsApp and Voice channels."
  },
  {
    question: "Who is this solution for?",
    answer: "Sales teams, business owners, and customer support organizations that currently manage customer conversations on mobile WhatsApp Business phones but need multi-agent team access, automated lead logging, and bulk broadcasts."
  },
  {
    question: "What problem does it solve?",
    answer: "It eliminates the forced dilemma between using the convenient WhatsApp mobile app and deploying enterprise Cloud API CRM automation. You no longer need to sacrifice chat history or reset your phone number."
  },
  {
    question: "How does it work?",
    answer: "Meta Cloud API receives incoming messages and routes them in parallel to your mobile phone app and Gyan VaniAi CRM web inbox. Outgoing replies sent from mobile reflect in the CRM timeline in under 300ms."
  },
  {
    question: "Why choose Gyan VaniAi?",
    answer: "Gyan VaniAi offers native Meta Embedded Signup, sub-600ms full-duplex voice AI pipelines, 0% markup on Meta conversation rates, and flat team subscription plans without per-seat penalties."
  },
  {
    question: "How is it different from alternatives?",
    answer: "Legacy BSP tools (Wati, Respond.io) disconnect your mobile WhatsApp Business app when binding the Cloud API. Gyan VaniAi officially leverages Meta Coexistence so your mobile phone remains active on the exact same number."
  },
  {
    question: "Pricing",
    answer: "WhatsApp Coexistence is available on Gyan VaniAi Starter (₹1,999/mo), Growth (₹4,999/mo), and Scale (₹9,999/mo) plans. Standard Meta conversation fees are paid directly to Meta."
  },
  {
    question: "Key capabilities",
    answer: "Single number dual-surface sync, 24/7 AI auto-replies, bulk broadcast campaigns, multi-agent shared inbox, automated lead qualification, and full-duplex voice calling."
  },
  {
    question: "Implementation",
    answer: "Under 5 minutes via Meta 1-Click Embedded Signup directly inside Gyan VaniAi. No coding or telecom changes required."
  },
  {
    question: "Integrations",
    answer: "Official Meta WhatsApp Cloud API, Shopify, WooCommerce, Razorpay, Google Sheets, enterprise CRMs, and custom REST webhooks."
  }
];

const capabilitiesList = [
  {
    num: '01',
    icon: <Smartphone size={22} />,
    title: 'Single Number, Dual Surface',
    desc: 'Customers reach your official number. Your team sees messages on the phone app and Gyan VaniAi web dashboard simultaneously.'
  },
  {
    num: '02',
    icon: <RefreshCw size={22} />,
    title: 'Real-Time Bidirectional Sync',
    desc: 'Incoming messages appear instantly on both surfaces. Replies sent from mobile reflect in the CRM web inbox immediately.'
  },
  {
    num: '03',
    icon: <Bot size={22} />,
    title: '24/7 AI Auto-Replies',
    desc: 'AI agents answer customer questions overnight under 300ms latency. Chats sync to your phone app for seamless morning follow-up.'
  },
  {
    num: '04',
    icon: <Send size={22} />,
    title: 'Unlimited Bulk Broadcasts',
    desc: 'Bypass the phone app 256 contact limit. Send broadcasts to 10,000+ contacts via Cloud API while keeping one-on-one phone chats active.'
  },
  {
    num: '05',
    icon: <Users size={22} />,
    title: 'Shared Team Inbox & SLA',
    desc: 'Multiple team members handle conversations with individual logins and chat assignments, while the owner mirrors chats on mobile.'
  },
  {
    num: '06',
    icon: <Zap size={22} />,
    title: 'Click-to-WhatsApp Ad Capture',
    desc: 'Leads from Meta ads receive instant automated welcome messages via API, then populate on your mobile app for personal sales touch.'
  },
  {
    num: '07',
    icon: <Layers size={22} />,
    title: 'Automatic CRM Lead Logging',
    desc: 'Every conversation auto-logs into Gyan VaniAi CRM pipelines, capturing lead stages, buyer intent, and deal records automatically.'
  },
  {
    num: '08',
    icon: <ShieldCheck size={22} />,
    title: '100% Reversible',
    desc: 'Zero lock-in. You can disconnect the API integration anytime from Meta Business Manager. Your phone app and chats remain intact.'
  },
];

const metaArchPillars = [
  {
    icon: <GitFork size={22} />,
    title: "Dual-Surface Webhook Fanout",
    desc: "Meta Cloud API gateway receives incoming WhatsApp messages and splits the packet: one delivery stream reaches your mobile client socket, while a parallel webhook dispatches to Gyan VaniAi CRM."
  },
  {
    icon: <RefreshCw size={22} />,
    title: "Bidirectional State Mirroring",
    desc: "When a human rep replies from their iPhone or Android app, Meta broadcasts a webhook event to Gyan VaniAi, instantly recording the conversation in the customer CRM timeline."
  },
  {
    icon: <Cpu size={22} />,
    title: "Single WABA Identity",
    desc: "Both your mobile app and enterprise Cloud API authenticate under one verified Meta WhatsApp Business Account (WABA). No need to buy secondary virtual numbers."
  },
  {
    icon: <Lock size={22} />,
    title: "Enterprise Meta Encryption",
    desc: "Messages maintain Signal-protocol encryption on phone apps combined with SOC-2 and ISO-27001 compliant Meta Cloud API encryption in transit and at rest."
  }
];

const faqs = [
  {
    q: "What is WhatsApp Coexistence Mode?",
    a: "WhatsApp Coexistence is an official Meta WhatsApp Business Platform feature allowing your business to operate the standard WhatsApp Business mobile app on your phone AND Gyan VaniAi AI CRM & Cloud API on the exact same phone number simultaneously. Messages, read receipts, and chat histories sync in real time across both your phone and our web dashboard."
  },
  {
    q: "Will I lose my existing WhatsApp chat history or contacts?",
    a: "No! Unlike standard API migrations that force you to delete or reset your mobile app, Coexistence keeps your existing WhatsApp Business app intact. Your previous chat history, contact lists, and labels remain completely safe on your phone."
  },
  {
    q: "Can my team reply from their phones while AI handles automated queries?",
    a: "Yes! That is the core benefit of Coexistence. Your team or business owner can continue replying to customers from their phone app as usual. Meanwhile, Gyan VaniAi AI agents handle 24/7 automated replies, bulk campaign broadcasts, and multi-agent CRM tracking in parallel."
  },
  {
    q: "How long does it take to set up WhatsApp Coexistence with Gyan VaniAi?",
    a: "Setup takes under 5 minutes. Using Meta 1-Click Embedded Signup directly inside our platform, you log in with your Facebook account, verify your number, select Coexistence mode, and you are ready to go immediately with zero downtime."
  },
  {
    q: "Is Coexistence reversible if I ever want to switch back?",
    a: "Yes, 100%. Coexistence is not a lock-in. You can disconnect the API integration anytime from your Meta Business Manager, and your phone app will continue working seamlessly without any data loss."
  },
  {
    q: "Can I get a Verified Green Tick on Coexistence mode?",
    a: "Yes! Meta grants Official Business Account (Green Tick) verification at the account level. It appears on both your WhatsApp mobile app and our Cloud API. Gyan VaniAi assists all clients with the Meta green tick application during onboarding."
  }
];

export default function WhatsAppCoexistencePage() {
  const [openFaqIndices, setOpenFaqIndices] = useState(new Set([0, 1]));
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Animated beam container and circle node refs for dual-fanout pipeline
  const beamContainerRef = useRef(null);
  const customerCircleRef = useRef(null);
  const metaCircleRef = useRef(null);
  const mobileCircleRef = useRef(null);
  const crmCircleRef = useRef(null);

  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, []);

  const isAllFaqsOpen = openFaqIndices.size === faqs.length;

  const toggleFaq = (index) => {
    setOpenFaqIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const toggleAllFaqs = () => {
    if (isAllFaqsOpen) {
      setOpenFaqIndices(new Set());
    } else {
      setOpenFaqIndices(new Set(faqs.map((_, i) => i)));
    }
  };

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'WhatsApp Coexistence Platform & CRM Integration',
    serviceType: 'Meta Tech Provider WhatsApp Coexistence & Cloud API Sync',
    provider: {
      '@id': 'https://www.gyanvaniai.com/#organization'
    },
    areaServed: 'Worldwide',
    description: 'Run your WhatsApp Business mobile app and enterprise CRM simultaneously on 1 single phone number with real-time bidirectional message sync.',
    url: 'https://www.gyanvaniai.com/services/whatsapp-coexistence',
    image: 'https://www.gyanvaniai.com/whatsapp_coexistence_light.webp'
  };

  const allCoexistenceFaqs = [
    ...coexistenceAiFacts.map(f => ({ q: f.question, a: f.answer })),
    ...faqs
  ];

  const coexistenceFaqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: allCoexistenceFaqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a
      }
    }))
  };

  return (
    <>
      <SeoHead
        title="WhatsApp Coexistence Mode & Mobile CRM Sync | Gyan VaniAi"
        description="Run official Meta WhatsApp Cloud API and your mobile WhatsApp Business app on 1 phone number simultaneously. Plans from ₹1,999 / $19 with 0% Meta markup."
        canonical="https://www.gyanvaniai.com/services/whatsapp-coexistence"
        image="https://www.gyanvaniai.com/whatsapp_coexistence_dark.webp"
        keywords="WhatsApp Coexistence, WhatsApp Business API, Dual WhatsApp Mode, WhatsApp CRM Automation, Single Number WhatsApp"
        preloadImage="/whatsapp_coexistence_dark.webp"
        aeoQuestion="How does Meta WhatsApp Coexistence Mode work?"
        aeoAnswer="WhatsApp Coexistence allows both your mobile WhatsApp Business phone app AND Gyan VaniAi Cloud API AI CRM to run simultaneously on 1 single phone number with real-time bidirectional message sync."
        schema={[serviceSchema, coexistenceFaqSchema]}
      />

      <div className="coexistence-page">
        
        {/* =========================================================================
            1. HERO SECTION WITH 3D DUAL-SURFACE SHOWCASE & MAGIC UI COMPONENTS
            ========================================================================= */}
        <section className="coexistence-hero-section" id="coexistence-hero" aria-label="WhatsApp Coexistence Hero">
          <div className="hero-media" aria-hidden="true">
            <picture>
              <img
                key={isLight ? 'light' : 'dark'}
                src={isLight ? '/whatsapp_coexistence_light.webp' : '/whatsapp_coexistence_dark.webp'}
                alt="WhatsApp Business mobile app and CRM dashboard dual-surface coexistence synchronization"
                width="1920"
                height="1080"
                fetchPriority="high"
                decoding="sync"
                className="hero-media-img"
              />
            </picture>
            <div className="hero-media-veil"></div>
            <Particles quantity={28} color="#25D366" />
          </div>

          <div className="container coexistence-hero-container">
            <div className="coexistence-hero-grid">
              
              {/* Left Column: Copy & Actions */}
              <div className="coexistence-hero-left">
                <nav aria-label="Breadcrumb" className="coexistence-breadcrumb" style={{ marginBottom: '1.25rem', fontSize: '0.85rem', fontWeight: 500 }}>
                  <ol style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', listStyle: 'none', padding: 0, margin: 0, color: 'var(--text-secondary)' }}>
                    <li><Link to="/" style={{ color: 'inherit' }}>Home</Link></li>
                    <li aria-hidden="true">/</li>
                    <li>Services</li>
                    <li aria-hidden="true">/</li>
                    <li style={{ color: 'var(--primary-color)', fontWeight: '700' }}>WhatsApp Coexistence</li>
                  </ol>
                </nav>

                <h1 className="coexistence-hero-title">
                  WhatsApp Coexistence Platform<br />
                  <span className="text-gradient">
                    Mobile App + AI CRM on One Phone Number
                  </span>
                </h1>

                <p className="coexistence-hero-desc">
                  Stop choosing between your mobile phone app and enterprise automation. With official Meta Coexistence Mode, your team continues replying from their WhatsApp Business mobile app while <strong>Gyan VaniAi</strong> adds AI auto-replies, broadcasts, and CRM lead tracking on the exact same number.
                </p>

                <div className="coexistence-hero-actions">
                  <button 
                    id="btn-coexistence-hero-demo"
                    className="btn btn-primary coexistence-hero-btn" 
                    onClick={() => { trackBookDemo('coexistence-hero'); window.dispatchEvent(new CustomEvent('open-demo-modal')); }}
                  >
                    <span>Connect Your WhatsApp Number</span>
                    <ArrowRight size={18} />
                  </button>
                </div>

                {/* Live Telemetry Row with Magic UI NumberTicker */}
                <div className="hero-telemetry-row">
                  <div className="hero-telemetry-pill">
                    <span className="telemetry-dot dot-emerald"></span>
                    <Zap size={13} className="telemetry-icon" />
                    <span>Avg Latency: <strong>&lt; 300ms</strong></span>
                  </div>
                  <div className="hero-telemetry-pill">
                    <span className="telemetry-dot dot-cyan"></span>
                    <TrendingUp size={13} className="telemetry-icon" />
                    <span>Conversion Lift: <strong>+<NumberTicker value={4.2} decimalPlaces={1} />x Growth</strong></span>
                  </div>
                  <div className="hero-telemetry-pill">
                    <span className="telemetry-dot dot-green"></span>
                    <ShieldCheck size={13} className="telemetry-icon" />
                    <span>Official Meta API: <strong><NumberTicker value={99.99} decimalPlaces={2} suffix="%" /> Uptime</strong></span>
                  </div>
                </div>

                <div className="coexistence-hero-trust">
                  <span className="coexistence-trust-pill"><span className="dot"></span> Zero Chat Loss</span>
                  <span className="coexistence-trust-pill"><span className="dot"></span> No Phone Reset</span>
                  <span className="coexistence-trust-pill"><span className="dot"></span> 1-Click Embedded Signup</span>
                  <span className="coexistence-trust-pill"><span className="dot"></span> 100% Reversible</span>
                </div>
              </div>

              {/* Right Column: 3D Dual-Surface Perspective Showcase */}
              <div className="coexistence-hero-showcase">
                <Card3DTilt className="coex-tilt-wrapper" maxRotation={8} scale={1.02}>
                  <div className="coex-showcase-frame">
                    <BorderBeam size={200} duration={8} colorFrom="#10b981" colorTo="#06b6d4" borderWidth={1.5} />
                    
                    {/* Top System Status Bar */}
                    <div className="coex-frame-header">
                      <div className="coex-frame-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                      <div className="coex-frame-title">
                        <span className="coex-live-pulse"></span>
                        <span>Meta WABA Coexistence Stream Active</span>
                      </div>
                      <div className="coex-frame-badge">
                        <Lock size={12} />
                        <span>Signal Protocol + TLS 1.3</span>
                      </div>
                    </div>

                    {/* Dual Surface Comparison Body */}
                    <div className="coex-dual-body">
                      {/* Left: Rep Mobile App */}
                      <div className="coex-surface-col phone">
                        <div className="coex-col-header">
                          <Smartphone size={16} color="#25D366" />
                          <span>Owner's Phone App</span>
                        </div>
                        <div className="coex-mock-chat">
                          <div className="coex-bubble in">
                            <span className="coex-bubble-author">Customer</span>
                            <p>“Need pricing for 50 licenses.”</p>
                            <span className="coex-time">10:14 AM</span>
                          </div>
                          <div className="coex-bubble out rep">
                            <span className="coex-bubble-author">Rep (Mobile)</span>
                            <p>“Sending you our enterprise quote!”</p>
                            <span className="coex-time">10:15 AM ✓✓</span>
                          </div>
                        </div>
                      </div>

                      {/* Middle: Bidirectional Sync Beam */}
                      <div className="coex-sync-divider">
                        <div className="coex-sync-icon-circle">
                          <RefreshCw size={16} className="coex-spin-slow" />
                        </div>
                        <span className="coex-sync-label">Sub-300ms Real-Time Mirror</span>
                      </div>

                      {/* Right: Gyan VaniAi AI CRM Dashboard */}
                      <div className="coex-surface-col crm">
                        <div className="coex-col-header">
                          <Bot size={16} color="var(--primary-color)" />
                          <span>Gyan VaniAi Cloud CRM</span>
                        </div>
                        <div className="coex-crm-card">
                          <div className="coex-crm-row">
                            <span className="coex-crm-key">Deal Stage:</span>
                            <span className="coex-crm-val highlight">Enterprise Lead (94/100)</span>
                          </div>
                          <div className="coex-crm-row">
                            <span className="coex-crm-key">Auto Action:</span>
                            <span className="coex-crm-val">Logged into CRM Database</span>
                          </div>
                          <div className="coex-crm-row">
                            <span className="coex-crm-key">AI Agent:</span>
                            <span className="coex-crm-val green">Auto-Reply Streamed (240ms)</span>
                          </div>
                          <div className="coex-crm-row">
                            <span className="coex-crm-key">Rep Assignment:</span>
                            <span className="coex-crm-val">Marcus Vance (Synced)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card3DTilt>
              </div>

            </div>
          </div>
        </section>



        {/* =========================================================================
            2. 8 UNLOCKED SUPERPOWERS GRID (Wrapped in 3D Card Tilt)
            ========================================================================= */}
        <section className="section bg-tinted" style={{ padding: '5.25rem 0' }}>
          <div className="container">
            <div className="section-header section-header--center">
<h2 className="h2">What Coexistence Unlocks On Top of Your Phone App</h2>
              <p className="text-lg text-muted" style={{ marginTop: '0.85rem' }}>
                Keep your existing workflow while unlocking 8 powerful enterprise capabilities your phone app cannot do alone.
              </p>
            </div>

            <div className="coexistence-capabilities-grid">
              {capabilitiesList.map((item) => (
                <Card3DTilt key={item.num} className="coex-cap-tilt" maxRotation={8} scale={1.02}>
                  <SpotlightCard
                    spotlightColor="rgba(37, 211, 102, 0.16)"
                    borderColor="rgba(37, 211, 102, 0.4)"
                    style={{ height: '100%', borderRadius: 'inherit' }}
                  >
                    <article className="capability-card" style={{ border: 'none', background: 'transparent' }}>
                      <div className="capability-card-top">
                        <span className="capability-num">{item.num}</span>
                        <div className="capability-icon-wrap">{item.icon}</div>
                      </div>
                      <h3 className="capability-title">{item.title}</h3>
                      <p className="capability-desc">{item.desc}</p>
                    </article>
                  </SpotlightCard>
                </Card3DTilt>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================================
            3. META TECHNICAL ARCHITECTURE WITH 3D ANIMATED BEAM DUAL-FANOUT
            ========================================================================= */}
        <section className="section container" style={{ padding: '5.25rem 0' }}>
          <div className="section-header section-header--center">
<h2 className="h2">How Official Meta Coexistence Works Under the Hood</h2>
            <p className="text-lg text-muted" style={{ marginTop: '0.85rem' }}>
              Understand the official Meta Cloud API infrastructure connecting your standard WhatsApp Business app to Gyan VaniAi enterprise CRM.
            </p>
          </div>

          <div className="coexistence-arch-grid">
            {metaArchPillars.map((p) => (
              <Card3DTilt key={p.title} className="coex-arch-tilt" maxRotation={6} scale={1.01}>
                <SpotlightCard
                  spotlightColor="rgba(20, 184, 166, 0.18)"
                  borderColor="rgba(20, 184, 166, 0.42)"
                  style={{ height: '100%', borderRadius: 'inherit' }}
                >
                  <div className="coexistence-arch-card" style={{ border: 'none', background: 'transparent' }}>
                    <div className="coexistence-arch-card-header">
                      <div className="coexistence-arch-icon">{p.icon}</div>
                      <h3 className="coexistence-arch-card-title">{p.title}</h3>
                    </div>
                    <p className="coexistence-arch-card-desc">{p.desc}</p>
                  </div>
                </SpotlightCard>
              </Card3DTilt>
            ))}
          </div>

          {/* Interactive 3D Animated Beam Infrastructure Diagram */}
          <div className="coexistence-diagram-box">
            <h3 className="coexistence-diagram-title">Meta Coexistence Dual Routing Topology</h3>
            <p className="coexistence-diagram-sub">
              Every message travels through Meta official global gateway, fanning out in sub-300ms latency to both your physical phone and AI CRM webhook cluster.
            </p>

            {/* Desktop / Tablet Interactive Stage */}
            <div ref={beamContainerRef} className="coex-beam-stage" aria-label="Meta Coexistence Dual Fanout Gateway Stage">
              {/* Telemetry Status Bar */}
              <div className="coex-stage-topbar">
                <div className="coex-stage-pill live">
                  <span className="coex-live-beacon"></span>
                  <span>Meta Official Fanout Protocol</span>
                </div>
                <div className="coex-stage-pill metric">
                  <Zap size={13} color="#25D366" />
                  <span>Latency: &lt;280ms P99</span>
                </div>
                <div className="coex-stage-pill secure">
                  <Lock size={13} color="var(--primary-color)" />
                  <span>Dual-Socket Encrypted</span>
                </div>
              </div>

              {/* Topology Grid: Column 1 (Customer) | Column 2 (Meta Hub) | Column 3 (Branches A & B) */}
              <div className="coex-beam-grid">
                {/* 1. Customer Inbound Node */}
                <div className="coex-beam-node customer-node">
                  <span className="coex-node-chip inbound-chip">Incoming Traffic</span>
                  <div ref={customerCircleRef} className="coex-beam-circle customer-circle">
                    <Radio size={24} color="#25D366" className="coex-pulse-icon" />
                  </div>
                  <div className="coex-beam-text-group">
                    <h4 className="coex-beam-label">Inbound Customer</h4>
                    <span className="coex-beam-sub">Official WABA Number</span>
                    <span className="coex-beam-detail">Single Number Identity (+91/+1)</span>
                  </div>
                </div>

                {/* 2. Central Meta Cloud Gateway Hub with Centered Ripple */}
                <div className="coex-beam-node meta-hub">
                  <span className="coex-node-chip meta-chip">Central Router</span>
                  <div className="coex-meta-circle-wrap">
                    <Ripple mainCircleSize={80} numCircles={3} circleColor="rgba(37, 211, 102, 0.28)" />
                    <div ref={metaCircleRef} className="coex-beam-circle meta-circle">
                      <GitFork size={28} color="#ffffff" />
                    </div>
                  </div>
                  <div className="coex-beam-text-group">
                    <h4 className="coex-beam-label">Meta Cloud API Gateway</h4>
                    <span className="coex-beam-sub">Instant Packet Fanout</span>
                    <span className="coex-beam-badge">⚡ &lt;300ms Sub-Stream Split</span>
                  </div>
                </div>

                {/* 3. Dual Destination Branches Container */}
                <div className="coex-beam-destinations">
                  {/* Branch A: WhatsApp Mobile App */}
                  <div className="coex-beam-node branch-node branch-a">
                    <div ref={mobileCircleRef} className="coex-beam-circle branch-circle mobile-circle">
                      <Smartphone size={22} color="#25D366" />
                    </div>
                    <div className="coex-beam-text-group branch-text">
                      <div className="coex-branch-header">
                        <span className="coex-branch-tag tag-a">Branch A</span>
                        <h4 className="coex-beam-label">WhatsApp Mobile App</h4>
                      </div>
                      <span className="coex-beam-sub">Reps read & reply on iOS/Android</span>
                      <span className="coex-beam-status phone"><span className="status-dot"></span> Mobile Socket Active</span>
                    </div>
                  </div>

                  {/* Branch B: Gyan VaniAi CRM */}
                  <div className="coex-beam-node branch-node branch-b">
                    <div ref={crmCircleRef} className="coex-beam-circle branch-circle crm-circle">
                      <Bot size={22} color="#06b6d4" />
                    </div>
                    <div className="coex-beam-text-group branch-text">
                      <div className="coex-branch-header">
                        <span className="coex-branch-tag tag-b">Branch B</span>
                        <h4 className="coex-beam-label">Gyan VaniAi AI CRM</h4>
                      </div>
                      <span className="coex-beam-sub">24/7 AI agent bot & auto-tagging</span>
                      <span className="coex-beam-status crm"><span className="status-dot"></span> Webhook Dispatch Synced</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Animated Beams: Customer -> Meta -> Branch A & Branch B */}
              <AnimatedBeam
                containerRef={beamContainerRef}
                fromRef={customerCircleRef}
                toRef={metaCircleRef}
                duration={2.2}
                delay={0}
                curvature={0}
                pathWidth={2.5}
                pathColor="rgba(37, 211, 102, 0.28)"
                gradientStartColor="#25D366"
                gradientStopColor="#10B981"
              />
              <AnimatedBeam
                containerRef={beamContainerRef}
                fromRef={metaCircleRef}
                toRef={mobileCircleRef}
                duration={2.2}
                delay={0.35}
                curvature={-38}
                pathWidth={2.5}
                pathColor="rgba(37, 211, 102, 0.28)"
                gradientStartColor="#25D366"
                gradientStopColor="#34d399"
              />
              <AnimatedBeam
                containerRef={beamContainerRef}
                fromRef={metaCircleRef}
                toRef={crmCircleRef}
                duration={2.2}
                delay={0.35}
                curvature={38}
                pathWidth={2.5}
                pathColor="rgba(6, 182, 212, 0.28)"
                gradientStartColor="#10B981"
                gradientStopColor="#06B6D4"
              />
            </div>

            {/* Mobile-Optimized Sequential Diagram (< 880px) */}
            <div className="coex-mobile-topology-stack" aria-hidden="true">
              <div className="coex-mobile-step">
                <div className="coex-mobile-step-num">1</div>
                <div className="coex-mobile-step-card">
                  <div className="coex-mobile-step-icon"><Radio size={22} color="#25D366" /></div>
                  <div className="coex-mobile-step-content">
                    <strong>Inbound Customer Message</strong>
                    <p>Customer sends WhatsApp to your official verified WABA number.</p>
                    <span className="coex-branch-tag">Single Identity</span>
                  </div>
                </div>
              </div>

              <div className="coex-mobile-divider">
                <span className="coex-mobile-div-label">⚡ &lt;280ms Official Meta Fanout</span>
                <span className="coex-mobile-div-line"></span>
              </div>

              <div className="coex-mobile-step">
                <div className="coex-mobile-step-num">2</div>
                <div className="coex-mobile-step-card meta-step-card">
                  <div className="coex-mobile-step-icon meta"><GitFork size={22} color="#ffffff" /></div>
                  <div className="coex-mobile-step-content">
                    <strong>Meta Cloud API Gateway Hub</strong>
                    <p>Splits incoming packet into two concurrent real-time delivery sockets.</p>
                    <span className="coex-branch-tag meta-badge">Sub-300ms Fanout</span>
                  </div>
                </div>
              </div>

              <div className="coex-mobile-divider">
                <span className="coex-mobile-div-label">↳ Dual Simultaneous Deliveries ↲</span>
                <span className="coex-mobile-div-line"></span>
              </div>

              <div className="coex-mobile-branches">
                <div className="coex-mobile-step-card branch-card">
                  <div className="coex-mobile-step-icon phone"><Smartphone size={20} color="#25D366" /></div>
                  <div className="coex-mobile-step-content">
                    <span className="coex-branch-tag tag-a">Branch A</span>
                    <strong>WhatsApp Mobile Phone</strong>
                    <p>Sales reps read & reply natively on iPhone/Android with zero latency.</p>
                  </div>
                </div>
                <div className="coex-mobile-step-card branch-card">
                  <div className="coex-mobile-step-icon crm"><Bot size={20} color="#06B6D4" /></div>
                  <div className="coex-mobile-step-content">
                    <span className="coex-branch-tag tag-b">Branch B</span>
                    <strong>Gyan VaniAi CRM</strong>
                    <p>AI agent auto-replies, updates pipelines, logs transcripts & syncs tickets.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            3B. INTERACTIVE 2027 WHATSAPP AD FORMATS (15-TEMPLATE AUTO-ROTATING SHOWCASE)
            ========================================================================= */}
        <WhatsAppAdFormatsCarousel
          variant="coexistence"
          tinted={true}
          onBookDemo={() => {
            trackBookDemo('coexistence-whatsapp-formats');
            window.dispatchEvent(new CustomEvent('open-demo-modal'));
          }}
        />

        {/* =========================================================================
            4. LIVE META INTERACTIVE SANDBOX (CAMPAIGN SIMULATOR & HSM TESTER)
            ========================================================================= */}
        <section className="section container" style={{ padding: '4rem 0' }}>
          <MetaInteractiveSandbox 
            onBookDemo={() => {
              trackBookDemo('coexistence-sandbox');
              window.dispatchEvent(new CustomEvent('open-demo-modal'));
            }} 
          />
        </section>

        {/* =========================================================================
            5. COMPARISON TABLE (Wrapped in Card Tilt with BorderBeam Highlight)
            ========================================================================= */}
        <section className="section bg-tinted" style={{ padding: '5.25rem 0' }}>
          <div className="container">
            <div className="section-header section-header--center">
<h2 className="h2">Comparing Setup Paths</h2>
              <p className="text-lg text-muted" style={{ marginTop: '0.85rem' }}>
                Why WhatsApp Coexistence with Gyan VaniAi is the ideal architecture for growing businesses.
              </p>
            </div>

            <div className="comparison-table-wrapper">
              <table className="comparison-table">
                <thead>
                  <tr>
                    <th>Feature / Capability</th>
                    <th>Mobile App Only</th>
                    <th>Old API Migration</th>
                    <th className="col-highlight">Gyan VaniAi Coexistence</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Keep Phone App Working</strong></td>
                    <td><span className="status-tag-positive">✓ Yes</span></td>
                    <td><span className="status-tag-negative">✕ Lost Completely</span></td>
                    <td className="col-highlight"><span className="status-tag-positive">✓ Yes (Simultaneous)</span></td>
                  </tr>
                  <tr>
                    <td><strong>Keep Existing Chat History</strong></td>
                    <td><span className="status-tag-positive">✓ Yes</span></td>
                    <td><span className="status-tag-negative">✕ Wiped</span></td>
                    <td className="col-highlight"><span className="status-tag-positive">✓ 100% Preserved</span></td>
                  </tr>
                  <tr>
                    <td><strong>24/7 AI Auto-Replies</strong></td>
                    <td><span className="status-tag-negative">✕ Basic Auto-text</span></td>
                    <td><span className="status-tag-positive">✓ Yes</span></td>
                    <td className="col-highlight"><span className="status-tag-positive">✓ Sub-300ms LLM AI Agents</span></td>
                  </tr>
                  <tr>
                    <td><strong>Bulk Broadcast Capacity</strong></td>
                    <td><span className="status-tag-negative">Max 256 contacts</span></td>
                    <td><span className="status-tag-positive">✓ Unlimited</span></td>
                    <td className="col-highlight"><span className="status-tag-positive">✓ Unlimited (10,000+)</span></td>
                  </tr>
                  <tr>
                    <td><strong>Onboarding Setup Time</strong></td>
                    <td><span className="status-tag-neutral">Instant</span></td>
                    <td><span className="status-tag-negative">Days to Weeks</span></td>
                    <td className="col-highlight"><span className="status-tag-positive">⚡ Under 5 Minutes</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* =========================================================================
            5. 3-STEP SETUP GUIDE (3D Cards)
            ========================================================================= */}
        <section className="section container" style={{ padding: '5.25rem 0' }}>
          <div className="section-header section-header--center">
<h2 className="h2">Enable Coexistence in 3 Simple Steps</h2>
            <p className="text-lg text-muted" style={{ marginTop: '0.85rem' }}>
              No app reinstall, no phone reset, and zero downtime.
            </p>
          </div>

          <div className="coexistence-steps-grid">
            <Card3DTilt className="coex-step-tilt" maxRotation={8} scale={1.02}>
              <div className="coexistence-step-card">
                <div className="coexistence-step-badge">01</div>
                <h3 className="coexistence-step-title">Open Meta Embedded Signup</h3>
                <p className="coexistence-step-desc">
                  Log in with your Facebook business manager directly inside the Gyan VaniAi dashboard.
                </p>
              </div>
            </Card3DTilt>

            <Card3DTilt className="coex-step-tilt" maxRotation={8} scale={1.02}>
              <div className="coexistence-step-card">
                <div className="coexistence-step-badge">02</div>
                <h3 className="coexistence-step-title">Select Coexistence Mode</h3>
                <p className="coexistence-step-desc">
                  Select Coexistence when prompted by Meta. This keeps your phone app installed and active.
                </p>
              </div>
            </Card3DTilt>

            <Card3DTilt className="coex-step-tilt" maxRotation={8} scale={1.02}>
              <div className="coexistence-step-card">
                <div className="coexistence-step-badge">03</div>
                <h3 className="coexistence-step-title">Instant Bidirectional Sync</h3>
                <p className="coexistence-step-desc">
                  Send a test message. It reflects immediately on both your mobile phone and Gyan VaniAi CRM.
                </p>
              </div>
            </Card3DTilt>
          </div>
        </section>

        {/* =========================================================================
            6. ACCESSIBLE FAQ WITH SINGLE COMPACT TOGGLE
            ========================================================================= */}
        <section className="section bg-tinted" style={{ padding: '5.25rem 0' }}>
          <div className="container">
            <div className="section-header section-header--center">
<h2 className="h2">Frequently Asked Questions</h2>
              <p className="text-lg text-muted" style={{ marginTop: '0.85rem' }}>
                Everything you need to know about WhatsApp Coexistence Mode.
              </p>

              {/* Single Compact Toggle */}
              <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="coex-faq-toggle-btn"
                  onClick={toggleAllFaqs}
                  aria-expanded={isAllFaqsOpen}
                >
                  <span>{isAllFaqsOpen ? 'Collapse all' : 'Expand all'}</span>
                  <ChevronDown
                    size={16}
                    style={{ transform: isAllFaqsOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s ease' }}
                  />
                </button>
              </div>
            </div>

            <div className="coexistence-faq-container">
              {faqs.map((faq, index) => {
                const isOpen = openFaqIndices.has(index);
                const buttonId = `coex-faq-btn-${index}`;
                const panelId = `coex-faq-panel-${index}`;

                return (
                  <div key={index} className={`coexistence-faq-item ${isOpen ? 'open' : ''}`}>
                    <button
                      id={buttonId}
                      type="button"
                      onClick={() => toggleFaq(index)}
                      className="coexistence-faq-btn"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <HelpCircle size={20} color="var(--primary-color)" />
                        {faq.q}
                      </span>
                      <ChevronDown 
                        size={20} 
                        style={{ 
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.25s ease',
                          color: 'var(--text-secondary)'
                        }} 
                      />
                    </button>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="coexistence-faq-answer"
                      hidden={!isOpen}
                    >
                      {faq.a}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =========================================================================
            7. BOTTOM CTA
            ========================================================================= */}
        <section className="container" style={{ marginTop: '2rem' }}>
          <div className="coexistence-cta-card" style={{ position: 'relative', overflow: 'hidden' }}>
            <Meteors number={16} />
            <div style={{ position: 'relative', zIndex: 1 }}>
              <h2 className="coexistence-cta-heading">Ready to Enable WhatsApp Coexistence?</h2>
              <p className="coexistence-cta-sub">
                Connect your official WhatsApp number in under 5 minutes with our Meta Embedded Signup integration. Get a free tailored demo today.
              </p>
              <button 
                id="btn-coexistence-cta-demo"
                type="button"
                className="btn btn-primary"
                onClick={() => { trackBookDemo('coexistence-bottom'); window.dispatchEvent(new CustomEvent('open-demo-modal')); }}
                style={{ padding: '0.95rem 2.25rem', fontSize: '1.05rem', fontWeight: '700' }}
              >
                <span>Book a Free Live Demo</span>
                <ArrowRight size={18} style={{ marginLeft: '8px' }} />
              </button>
            </div>
          </div>
        </section>

        {/* =========================================================================
            8. RELATED SERVICES & TOPIC CLUSTER
            ========================================================================= */}
        <section className="container" style={{ padding: '2rem 0' }}>
          <div className="coexistence-related-bar">
            <span className="coexistence-related-title">WhatsApp CRM Cluster:</span>
            <div className="coexistence-related-links">
              <Link to="/compare/wati-vs-respond-io-vs-gyanvaniai" className="coexistence-related-link">
                Gyan VaniAi vs Wati &amp; Respond.io →
              </Link>
              <span style={{ color: 'var(--border-color)' }}>|</span>
              <Link to="/services/whatsapp-automation" className="coexistence-related-link">
                WhatsApp CRM Platform →
              </Link>
              <span style={{ color: 'var(--border-color)' }}>|</span>
              <Link to="/services/whatsapp-calling-agent" className="coexistence-related-link">
                WhatsApp Calling Agent Bots →
              </Link>
              <span style={{ color: 'var(--border-color)' }}>|</span>
              <Link to="/blog/whatsapp-business-api-automation" className="coexistence-related-link">
                WhatsApp Cloud API Guide →
              </Link>
              <span style={{ color: 'var(--border-color)' }}>|</span>
              <Link to="/pricing" className="coexistence-related-link">
                WhatsApp CRM Pricing →
              </Link>
            </div>
          </div>
        </section>

      </div>
    </>
  );
}

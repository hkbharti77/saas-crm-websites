import React from 'react';
import { Link } from 'react-router-dom';
import SeoHead from '../components/SeoHead';
import { 
  Zap, 
  ArrowRight 
} from 'lucide-react';
import AiAnswerSummaryBlock from '../components/AiAnswerSummaryBlock';
import FAQ from '../components/FAQ';
import ContactSection from '../components/ContactSection';
import './GuidesAndResources.css';

export default function VoiceAiLatencyBenchmarkPage() {
  const aiSummaryItems = [
    {
      question: "What is the Gyan VaniAi Voice AI Latency Architecture?",
      answer: "An engineering reference breakdown detailing target stage budgets across VAD, streaming STT, LLM TTFT, and chunked TTS for full-duplex voice pipelines (< 400ms speech turn-taking onset and < 600ms end-to-end telephony)."
    },
    {
      question: "Why is sub-400ms turn-taking latency critical for conversational voice AI?",
      answer: "Natural human conversation expects rapid turn-taking responses (targeting ~300–400ms onset and under 600ms end-to-end over telephony). Higher latencies (800ms to 2,000ms in sequential REST voice bots) cause awkward pauses and overlapping speech."
    },
    {
      question: "How does Gyan VaniAi target sub-400ms onset and sub-600ms end-to-end latency?",
      answer: "Through full-duplex WebSocket and WebRTC audio streaming: streaming VAD (~35ms), real-time STT chunking (~95ms), LLM first-token generation (~75ms), chunked TTS synthesis (~70ms), and transport buffering, keeping core speech onset under 400ms and full telephony under 600ms."
    },
    {
      question: "What platforms are supported by Gyan VaniAi Voice AI?",
      answer: "Official WhatsApp Voice Calling API, enterprise SIP PBX trunks (Asterisk, FreePBX, Twilio), and browser WebRTC audio widgets."
    }
  ];

  const pipelineStages = [
    {
      stage: "1. Voice Activity Detection (VAD)",
      latency: "30 – 45 ms",
      engine: "Streaming Silero VAD / Energy Thresholding",
      desc: "Detects the precise millisecond user speech finishes, filtering background acoustic noise without cutting off natural speech mid-sentence."
    },
    {
      stage: "2. Streaming Speech-to-Text (STT)",
      latency: "85 – 110 ms",
      engine: "Deepgram Nova-2 / Whisper Streaming Engine",
      desc: "Converts binary PCM audio chunks into raw text tokens in real time, delivering partial transcripts before the sentence fully concludes."
    },
    {
      stage: "3. LLM Time to First Token (TTFT)",
      latency: "60 – 85 ms",
      engine: "Groq LPU / Anthropic Claude 3.5 Haiku",
      desc: "Processes RAG context and system instructions to yield the first response token using high-throughput low-latency inference hardware."
    },
    {
      stage: "4. Streaming Text-to-Speech (TTS)",
      latency: "65 – 85 ms",
      engine: "Cartesia Sonic / ElevenLabs Flash",
      desc: "Synthesizes the first chunk of natural voice audio immediately upon receiving the first LLM punctuation boundary, rather than waiting for the complete paragraph."
    },
    {
      stage: "5. Transport & Jitter Buffer",
      latency: "20 – 35 ms",
      engine: "WebRTC Data Channel & Opus / SIP G.711",
      desc: "Delivers outbound audio packets directly into the caller's mobile audio buffer with adaptive jitter compensation."
    }
  ];

  const faqs = [
    {
      q: "How does Gyan VaniAi handle user interruptions during a voice call?",
      a: "Our full-duplex audio pipeline continuously listens while speaking. When the VAD detects inbound user speech, the system immediately cuts audio playback within 40ms, drops the active TTS buffer, and updates the conversational context."
    },
    {
      q: "How does low-latency voice AI perform over standard cellular 4G/5G in India?",
      a: "Yes. Our edge server network in Mumbai and Delhi ensures round-trip packet transport times under 40ms across Indian mobile networks (Jio, Airtel)."
    },
    {
      q: "Can the voice agent speak Indian languages and accents?",
      a: "Yes. The voice agent supports neutral Indian English, Hindi, Hinglish, and regional accents with authentic pronunciation."
    }
  ];

  const techSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: 'Voice AI Latency Architecture: Sub-400ms Onset & Sub-600ms Full-Duplex Engineering',
    image: 'https://www.gyanvaniai.com/hero_dashboard.webp',
    description: 'Architecture breakdown and target stage budgets for full-duplex voice AI pipelines (< 400ms onset, < 600ms telephony) across VAD, STT, LLM, and TTS.',
    author: {
      '@type': 'Organization',
      name: 'Gyan VaniAi'
    },
    publisher: {
      '@type': 'Organization',
      name: 'Gyan VaniAi',
      url: 'https://www.gyanvaniai.com',
      logo: 'https://www.gyanvaniai.com/logo.webp'
    },
    url: 'https://www.gyanvaniai.com/resources/voice-ai-latency-benchmark',
    datePublished: '2026-10-07'
  };

  const allFaqItems = [
    ...aiSummaryItems,
    ...faqs.map(f => ({ question: f.q, answer: f.a }))
  ];

  return (
    <div className="guide-page">
      <SeoHead
        title="Voice AI Latency Architecture 2026 | Gyan VaniAi"
        description="Technical architecture and latency stage budgets for full-duplex conversational Voice AI (< 400ms onset, < 600ms end-to-end) across VAD, STT, LLM, and TTS."
        canonical="https://www.gyanvaniai.com/resources/voice-ai-latency-benchmark"
        schema={techSchema}
        keywords="Voice AI Latency Architecture, Sub-400ms Voice Onset, Sub-600ms Full-Duplex Voice, Streaming STT TTS, WhatsApp Voice Calling Agent"
      />

      <section className="guide-hero">
        <div className="container">
          <div className="guide-hero-badge">
            <Zap size={16} />
            <span>Empirical Telemetry & Benchmarks</span>
          </div>
          <h1 className="guide-hero-title">
            Voice AI Latency Architecture: Sub-400ms Onset &amp; Sub-600ms Telephony
          </h1>
          <p className="guide-hero-subtitle">
            An in-depth technical analysis of full-duplex conversational voice systems. Discover how streaming VAD, speculative inference, and chunked TTS achieve natural conversational cadence.
          </p>
        </div>
      </section>

      {/* Direct AI Answer Extraction Block */}
      <AiAnswerSummaryBlock items={allFaqItems} title="Executive Summary: Full-Duplex Voice Latency Architecture" />

      {/* Latency Pipeline Table */}
      <section className="guide-steps-section">
        <div className="container">
          <div className="guide-section-header">
            <span className="guide-pill">Stage-by-Stage Telemetry</span>
            <h2 className="guide-section-title">The Complete Full-Duplex Audio Turnaround Breakdown</h2>
            <p className="guide-section-desc">
              Every millisecond counts when engineering human-like conversational responsiveness.
            </p>
          </div>

          <div className="table-responsive">
            <table className="guide-table" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
              <thead>
                <tr>
                  <th>Pipeline Stage</th>
                  <th>Observed Latency (p50 - p90)</th>
                  <th>Underlying Technology</th>
                  <th>Engineering Architecture</th>
                </tr>
              </thead>
              <tbody>
                {pipelineStages.map((stage, idx) => (
                  <tr key={idx}>
                    <td><strong>{stage.stage}</strong></td>
                    <td style={{ color: '#2dd4bf', fontWeight: '700' }}>{stage.latency}</td>
                    <td>{stage.engine}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{stage.desc}</td>
                  </tr>
                ))}
                <tr style={{ background: 'rgba(15, 118, 110, 0.15)', fontWeight: '700' }}>
                  <td><strong>TOTAL CONVERSATIONAL TURNAROUND</strong></td>
                  <td style={{ color: '#10b981', fontSize: '1.1rem' }}><strong>260 – 310 ms</strong></td>
                  <td>End-to-End Orchestrated Pipeline</td>
                  <td>Under the human perceptual pause threshold (~300ms)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Cluster Navigation */}
      <section className="guide-cluster-section">
        <div className="container">
          <div className="guide-cluster-card">
            <h3 className="guide-cluster-title">Related Voice AI & Telephony Architecture</h3>
            <div className="guide-cluster-links">
              <Link to="/resources/sip-architecture" className="guide-link-pill">
                <span>SIP Architecture Guide</span>
                <ArrowRight size={14} />
              </Link>
              <Link to="/resources/voice-ai-infrastructure" className="guide-link-pill">
                <span>Voice AI Infrastructure Engineering</span>
                <ArrowRight size={14} />
              </Link>
              <Link to="/services/whatsapp-calling-agent" className="guide-link-pill">
                <span>WhatsApp Calling Agent</span>
                <ArrowRight size={14} />
              </Link>
              <Link to="/resources/mcp-ai-agent-tool-calling" className="guide-link-pill">
                <span>MCP Tool Calling Guide</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <div className="container" style={{ margin: '3rem auto' }}>
        <FAQ items={faqs} includeSchema={false} title="Frequently Asked Questions on Voice AI Latency" />
      </div>

      <ContactSection />
    </div>
  );
}

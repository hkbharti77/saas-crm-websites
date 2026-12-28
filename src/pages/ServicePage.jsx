import React, { useEffect } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { ArrowRight, CheckCircle } from 'lucide-react';
import SeoHead from '../components/SeoHead';
import { trackBookDemo } from '../utils/analytics';

const serviceData = {
  'crm-development': {
    title: 'CRM Development',
    description: 'Custom CRM solutions tailored to your unique business workflow, ensuring high adoption rates and streamlined processes.',
    features: [
      'Multi-tenant architectures ensuring strict data isolation',
      'Integration with existing ERPs and third-party tools',
      'Custom dashboards and analytics reporting',
      'Automated workflow triggers and alerts',
      'Bank-grade security and compliance'
    ],
    imageUrl: '/extra-hero-new.webp'
  },
  'ai-chatbots': {
    title: 'AI Chatbots',
    description: 'Intelligent AI agents that can handle customer support, sales inquiries, and complex operational tasks 24/7.',
    features: [
      'RAG Knowledge Systems to answer from your proprietary data',
      'Human handoff protocols with context retention',
      'Multi-language support and sentiment analysis',
      'Sub-300ms response times for fluid conversations',
      'Analytics dashboard to monitor chatbot performance'
    ],
    imageUrl: '/whatsapp-features-new.webp'
  },
  'whatsapp-automation': {
    title: 'WhatsApp Automation & Meta Coexistence',
    description: 'Built-in Meta Tech Provider support with WhatsApp Coexistence and 1-Click Embedded Signup. Connect your existing WhatsApp Business number directly without complex Meta setup.',
    features: [
      'Built-in Meta Tech Provider & WhatsApp Coexistence Support',
      '1-Click Embedded Signup (No complex Meta account creation process)',
      'Official WhatsApp Business API integration',
      'Automated onboarding, drip campaigns, and instant replies',
      'Interactive messages (buttons, lists, catalog products)',
      'Shared team inbox for multi-agent support'
    ],
    imageUrl: '/ai-chatbots-hero-new.webp'
  }
};

export default function ServicePage() {
  const { serviceId } = useParams();
  const service = serviceData[serviceId];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [serviceId]);

  if (!service) {
    return <Navigate to="/" />;
  }

  return (
    <>
      <SeoHead
        title={`${service.title} | Gyan VaniAi Services`}
        description={service.description}
        canonical={`https://www.gyanvaniai.com/services/${serviceId}`}
        image={`https://www.gyanvaniai.com${service.imageUrl}`}
        preloadImage={service.imageUrl}
      />
      <div className="service-page" style={{ background: 'var(--bg-base)' }}>
        <div className="container" style={{ padding: '6rem 1rem 4rem', maxWidth: '900px', margin: '0 auto', minHeight: '80vh' }}>
        <div style={{ textAlign: 'center', marginBottom: '4rem' }}>
          <h1 className="h1" style={{ marginBottom: '1.5rem', color: 'var(--text-primary)' }}>{service.title}</h1>
          <p className="text-lg text-muted" style={{ maxWidth: '700px', margin: '0 auto' }}>
            {service.description}
          </p>
        </div>

        <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto 4rem auto', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.3)', display: 'flex', justifyContent: 'center' }}>
          <img src={service.imageUrl} alt={service.title} width="800" height="600" style={{ width: '100%', height: 'auto', display: 'block' }} fetchPriority="high" decoding="sync" />
        </div>

        <div className="premium-card" style={{ padding: '3rem', marginBottom: '4rem', background: 'var(--glass-bg)', backdropFilter: 'blur(10px)', border: '1px solid var(--border-color)', borderRadius: '16px' }}>
          <h2 className="h3" style={{ marginBottom: '2.5rem', color: 'var(--text-primary)', textAlign: 'center' }}>Key Features</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
            {service.features.map((feature, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <CheckCircle size={24} color="var(--primary-color)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <h2 className="h3" style={{ marginBottom: '1.5rem', color: 'var(--text-primary)' }}>Ready to get started?</h2>
          <button 
            onClick={() => {
              const source = `service_${service.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
              trackBookDemo(source);
              window.dispatchEvent(new CustomEvent('open-demo-modal', {
                detail: {
                  prefill: `I am interested in your ${service.title} services. Please provide more information.`,
                  source,
                }
              }));
            }}
            className="btn btn-primary" 
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '1rem 2rem', fontSize: '1.1rem', borderRadius: '12px' }}
          >
            Request a Consultation <ArrowRight size={20} />
          </button>
        </div>
      </div>
    </div>
    </>
  );
}

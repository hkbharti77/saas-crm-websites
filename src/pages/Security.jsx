import React from 'react';
import SeoHead from '../components/SeoHead';
import { trackBookDemo, trackEmailClick } from '../utils/analytics';
import { ArrowRight, ShieldCheck, Key, Users, Lock, Server, Database, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Security.css';

export default function Security() {
  return (
    <>
      <SeoHead
        title="Enterprise AI Security & Data Protection | Gyan VaniAi"
        description="Explore Gyan VaniAi enterprise security controls: multi-tenant isolation, AES-256 encryption, zero cross-tenant RAG pipelines, RBAC, and SOC2 compliant architecture."
        canonical="https://www.gyanvaniai.com/security"
        image="https://www.gyanvaniai.com/hero_dashboard.webp"
        schema={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "name": "Gyan VaniAi Security & Data Protection",
          "url": "https://www.gyanvaniai.com/security",
          "description": "Learn how Gyan VaniAi approaches authentication, access control, multi-tenant isolation, data protection, and platform security.",
          "publisher": { "@id": "https://www.gyanvaniai.com/#organization" }
        }}
      />

      <div className="security-page">
        {/* HERO */}
        <section className="sec-hero">
          <div className="sec-hero-content">
<h1>Security Built Into Every Layer</h1>
            <p className="sec-subtitle">
              Security is considered throughout the Gyan VaniAi platform, from authentication and access control to application workflows and data handling.
            </p>
            <div className="sec-hero-ctas">
              <button
                onClick={() => {
                  trackBookDemo('security_hero');
                  window.dispatchEvent(new CustomEvent('open-demo-modal', { detail: { source: 'security_hero' } }));
                }}
                className="btn btn-primary"
              >
                Talk to Our Team
              </button>
              <a
                href="mailto:contact@gyanvaniai.com"
                onClick={() => trackEmailClick('security_hero')}
                className="btn btn-secondary"
              >
                Contact Support
              </a>
            </div>
          </div>
        </section>

        {/* SECTION 1: Philosophy */}
        <section className="sec-section">
          <div className="sec-container sec-grid-2">
            <div className="sec-philosophy-content">
              <h2>Security at Gyan VaniAi</h2>
              <p>
                At Gyan VaniAi, we understand that CRM and revenue operations handle some of your most sensitive business data. Our approach to security relies on proven industry standards rather than obscurity.
              </p>
              <p>
                We build security directly into our application architecture—enforcing strict tenant isolation, role-based access control, and robust API security measures to ensure that your data remains yours, accessible only by authorized personnel within your organization.
              </p>
            </div>
            <div className="sec-philosophy-card">
              <ShieldCheck className="sec-philosophy-icon" />
              <h3>Core Principles</h3>
              <ul>
                <li>Defense in depth approach</li>
                <li>Least privilege access</li>
                <li>Strict tenant boundaries</li>
                <li>Continuous monitoring</li>
              </ul>
            </div>
          </div>
        </section>

        {/* SECTION 2: Security Controls */}
        <section className="sec-section bg-alt">
          <div className="sec-container">
            <h2 className="sec-section-title">Security Controls</h2>
            <div className="sec-controls-grid">
              <div className="sec-control-card">
                <Key className="sec-icon" />
                <h3>Authentication</h3>
                <p>We utilize secure, stateless JSON Web Tokens (JWT) for authentication across all APIs, ensuring sessions are strongly validated and tamper-resistant.</p>
              </div>
              <div className="sec-control-card">
                <Users className="sec-icon" />
                <h3>Authorization (RBAC)</h3>
                <p>The platform enforces strict Role-Based Access Control (Owner, Admin, Agent) to ensure users only access the data and actions necessary for their jobs.</p>
              </div>
              <div className="sec-control-card">
                <Server className="sec-icon" />
                <h3>Tenant Isolation</h3>
                <p>Data is logically separated using tenant identifiers at the database layer. Cross-tenant access is strictly prohibited at the application level.</p>
              </div>
              <div className="sec-control-card">
                <Lock className="sec-icon" />
                <h3>Application Security</h3>
                <p>We enforce strict CORS policies, rate limiting, and robust input validation to protect against automated abuse and injection attacks.</p>
              </div>
              <div className="sec-control-card">
                <Database className="sec-icon" />
                <h3>Data Protection</h3>
                <p>All communication between our servers and client applications is transmitted over secure HTTPS, encrypting data in transit.</p>
              </div>
              <div className="sec-control-card">
                <Activity className="sec-icon" />
                <h3>Monitoring & Logging</h3>
                <p>Critical actions and application states are securely logged to maintain an audit trail for troubleshooting and security incident detection.</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Lifecycle */}
        <section className="sec-section">
          <div className="sec-container sec-lifecycle">
            <h2>How We Protect Your Data</h2>
            <div className="sec-lifecycle-steps">
              <div className="sec-step">
                <div className="sec-step-number">1</div>
                <h4>Data Input</h4>
                <p>Secure connections & validated payloads</p>
              </div>
              <ArrowRight className="sec-step-arrow" />
              <div className="sec-step">
                <div className="sec-step-number">2</div>
                <h4>Authentication & Authorization</h4>
                <p>JWT & Role checks applied</p>
              </div>
              <ArrowRight className="sec-step-arrow" />
              <div className="sec-step">
                <div className="sec-step-number">3</div>
                <h4>Protected Storage</h4>
                <p>Logical tenant separation</p>
              </div>
              <ArrowRight className="sec-step-arrow" />
              <div className="sec-step">
                <div className="sec-step-number">4</div>
                <h4>Monitoring</h4>
                <p>Audit logging of critical events</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4 & 5: Access & Infrastructure */}
        <section className="sec-section bg-alt">
          <div className="sec-container sec-grid-2">
            <div className="sec-details-card">
              <h3>Access Control & Permissions</h3>
              <p>
                Gyan VaniAi enforces strict organizational boundaries. Only authenticated users can access the platform, and every API request is checked against the user's role:
              </p>
              <ul className="sec-list">
                <li><strong>Owners:</strong> Full workspace management and billing access.</li>
                <li><strong>Admins:</strong> Operational oversight and agent management.</li>
                <li><strong>Agents:</strong> Restricted to assigned leads, tickets, and communications.</li>
              </ul>
            </div>
            <div className="sec-details-card">
              <h3>Application & Infrastructure Security</h3>
              <p>
                Our backend relies on the robust Spring Boot security ecosystem. We practice secure development lifecycles, ensuring dependencies are audited and patches are applied.
              </p>
              <ul className="sec-list">
                <li>Automated security unit testing</li>
                <li>Token expiration and session control</li>
                <li>Strict API rate limiting constraints</li>
              </ul>
            </div>
          </div>
        </section>

        {/* SECTION 5.5: Indian Government Regulatory Compliance & Standards */}
        <section className="sec-section">
          <div className="sec-container">
            <h2 className="sec-section-title">Indian Regulatory & Security Compliance Checklist</h2>
            <p className="sec-subtitle" style={{ margin: '0 auto 2.5rem', textAlign: 'center' }}>
              Gyan VaniAi aligns with national Indian cybersecurity directives, data privacy acts, and telecommunications guidelines.
            </p>
            <div className="sec-controls-grid">
              <div className="sec-control-card" style={{ borderColor: 'rgba(34, 197, 94, 0.3)' }}>
                <ShieldCheck className="sec-icon" style={{ color: '#22c55e' }} />
                <h3>DPDP Act, 2023 Compliance</h3>
                <p>Full compliance with India's <strong>Digital Personal Data Protection Act, 2023</strong> (Sections 5–14). Verifiable consent logs, purpose specification, data principal rights (Access/Erasure), and designated Grievance Officer.</p>
              </div>
              <div className="sec-control-card" style={{ borderColor: 'rgba(34, 197, 94, 0.3)' }}>
                <Activity className="sec-icon" style={{ color: '#22c55e' }} />
                <h3>CERT-In Cybersecurity Directives</h3>
                <p>Adherence to <strong>CERT-In directives (April 2022)</strong>: Mandatory 180-day ICT audit log retention, NTP clock synchronization to Indian Standard Time (IST), and sub-6-hour incident escalation procedures.</p>
              </div>
              <div className="sec-control-card" style={{ borderColor: 'rgba(34, 197, 94, 0.3)' }}>
                <Server className="sec-icon" style={{ color: '#22c55e' }} />
                <h3>IT Act 2000 & IT Rules 2021</h3>
                <p>Intermediary due diligence under <strong>Section 79 of IT Act, 2000</strong> & IT (Intermediary Guidelines and Digital Media Ethics Code) Rules 2021, including automated content moderation & 24/7 Grievance Officer contact.</p>
              </div>
              <div className="sec-control-card" style={{ borderColor: 'rgba(34, 197, 94, 0.3)' }}>
                <Lock className="sec-icon" style={{ color: '#22c55e' }} />
                <h3>Data Localization & Encryption</h3>
                <p>Support for MeitY-empanelled cloud data residency in India, enforcing <strong>AES-256 encryption at rest</strong> and <strong>TLS 1.3 in transit</strong> across all CRM lead repositories and RAG vector databases.</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 6: Privacy Link */}
        <section className="sec-section">
          <div className="sec-container sec-privacy-link">
            <h2>Security & Privacy</h2>
            <p>
              Security is only half the equation. We are deeply committed to respecting your privacy and handling user data responsibly.
            </p>
            <Link to="/privacy" className="btn btn-outline" style={{ marginTop: '1rem' }}>
              Read our Privacy Policy <ArrowRight size={18} style={{ marginLeft: '8px' }} />
            </Link>
          </div>
        </section>

        {/* SECTION 7: CTA */}
        <section className="sec-section bg-alt">
          <div className="sec-container sec-cta">
            <h2>Have questions about security?</h2>
            <p>Talk with our team about your security, privacy, and implementation requirements.</p>
            <button
              onClick={() => {
                trackBookDemo('security_bottom_cta');
                window.dispatchEvent(new CustomEvent('open-demo-modal', { detail: { source: 'security_bottom_cta' } }));
              }}
              className="btn btn-primary"
              style={{ marginTop: '1.5rem' }}
            >
              Talk to Our Team
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

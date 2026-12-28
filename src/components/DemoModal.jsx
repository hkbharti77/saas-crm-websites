import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ExternalLink, AlertTriangle, ShieldAlert, Clock, Database, Check } from 'lucide-react';
import { trackLiveDemoModalOpen, trackDemoLaunch } from '../utils/analytics';
import './DemoModal.css';

export default function DemoModal({ isOpen, onClose, source = 'unknown' }) {
  const [agreed, setAgreed] = useState(false);
  const wasOpenRef = useRef(false);
  const contentRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      trackLiveDemoModalOpen(source);
    } else if (!isOpen) {
      wasOpenRef.current = false;
    }
  }, [isOpen, source]);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement;
      document.body.style.overflow = 'hidden';
      const raf =
        typeof window.requestAnimationFrame === 'function'
          ? window.requestAnimationFrame(() => closeBtnRef.current?.focus())
          : null;
      return () => {
        document.body.style.overflow = '';
        if (raf !== null && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(raf);
        }
        const prev = previousFocusRef.current;
        previousFocusRef.current = null;
        if (prev && prev.isConnected && typeof prev.focus === 'function') {
          prev.focus({ preventScroll: true });
        }
      };
    }
    document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && contentRef.current) {
        const focusables = [
          ...contentRef.current.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          ),
        ];
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !contentRef.current.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !contentRef.current.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (typeof document === 'undefined' || !isOpen) return null;

  return createPortal(
    <div
      className="demo-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-modal-heading"
    >
      <div className="demo-modal-content" ref={contentRef}>
        <button ref={closeBtnRef} type="button" className="demo-modal-close" onClick={onClose} aria-label="Close demo modal">
          <X size={20} />
        </button>

        <div className="demo-modal-header">
          <div className="demo-modal-icon-badge">
            <ExternalLink size={22} className="demo-icon" />
          </div>
          <div>
            <h3 className="demo-modal-title" id="demo-modal-heading">Try Gyan VaniAi Live Demo</h3>
            <span className="demo-url-badge">connect.gyanvaniai.com</span>
          </div>
        </div>

        <p className="demo-modal-subtitle">
          Experience our AI CRM, WhatsApp Automation, and Intelligent Workflow agents live in action.
        </p>

        <div className="demo-modal-body">
          <div className="demo-disclaimer-box">
            <div className="disclaimer-header">
              <AlertTriangle size={17} className="warning-icon" />
              <span>Demo Terms &amp; 7-Day Data Retention Policy</span>
            </div>

            <div className="disclaimer-items">
              <div className="disclaimer-item">
                <Clock size={16} className="item-icon" />
                <div>
                  <strong>7-Day Evaluation Period:</strong> Your demo account is provided for evaluation and testing purposes. The 7-day evaluation period begins when your demo account is created.
                </div>
              </div>

              <div className="disclaimer-item">
                <Database size={16} className="item-icon" />
                <div>
                  <strong>Automatic Data Deletion:</strong> If you do not upgrade to a paid plan before the evaluation period ends, demo data associated with your account may be permanently deleted from active systems, including your profile, test records, configurations, and other demo-generated data.
                </div>
              </div>

              <div className="disclaimer-item">
                <ShieldAlert size={16} className="item-icon" />
                <div>
                  <strong>Data Retention &amp; Backups:</strong> Data deleted under this policy may remain temporarily in system backups or security logs until their applicable retention periods expire. Certain information may be retained where required by applicable law, security requirements, dispute resolution, or other legitimate purposes.
                </div>
              </div>

              <div className="disclaimer-item">
                <AlertTriangle size={16} className="item-icon" />
                <div>
                  <strong>Data Retention &amp; Responsibility:</strong> Please export or otherwise preserve any information you wish to keep before the 7-day evaluation period ends. Except where required by applicable law, Gyan VaniAi is not responsible for data permanently deleted in accordance with this policy.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="demo-modal-footer">
          <label className="demo-consent-checkbox" htmlFor="chk-demo-consent">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              id="chk-demo-consent"
            />
            <span className="checkbox-custom" aria-hidden="true">
              {agreed && <Check size={14} color="#ffffff" />}
            </span>
            <span className="consent-text">
              I understand and agree that my demo data may be deleted after the 7-day evaluation period unless I upgrade to a paid plan, subject to the Demo Data Retention Policy and applicable law.
            </span>
          </label>

          <div className="demo-modal-actions">
            {!agreed && (
              <span className="demo-consent-helper">Accept the demo data policy to continue.</span>
            )}
            {agreed ? (
              <a
                href="https://connect.gyanvaniai.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary demo-launch-btn"
                onClick={() => {
                  trackDemoLaunch(source);
                  onClose();
                }}
                id="btn-launch-live-demo"
              >
                <span>Launch Live Demo</span>
                <ExternalLink size={16} />
              </a>
            ) : (
              <button
                type="button"
                className="btn btn-primary demo-launch-btn disabled"
                disabled
                id="btn-launch-live-demo"
              >
                <span>Launch Live Demo</span>
                <ExternalLink size={16} />
              </button>
            )}

            <a
              href="/terms#demo-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="demo-terms-link"
            >
              Read Full Legal Policy &amp; Terms
            </a>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

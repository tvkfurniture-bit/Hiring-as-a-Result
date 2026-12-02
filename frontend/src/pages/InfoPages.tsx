import React, { useState } from 'react';
import { HelpCircle, Mail, Send, ShieldCheck } from 'lucide-react';
import { ROUTES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

interface InfoPageProps {
  mode: 'about' | 'faqs' | 'contact' | 'terms' | 'privacy';
  onNavigate: (route: string) => void;
}

export const InfoPages: React.FC<InfoPageProps> = ({ mode, onNavigate }) => {
  const { user, settings, showToast } = useAuth();

  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const handleSubmitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.submitSupportTicket({ name, email, subject, message });
      setTicketId(res.ticketId);
      setSubject('');
      setMessage('');
      showToast('success', `Support inquiry logged (${res.ticketId}).`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to submit support message.');
    } finally {
      setSending(false);
    }
  };

  if (mode === 'about') {
    return (
      <div className="section">
        <div className="container" style={{ maxWidth: 880 }}>
          <span className="badge badge-info" style={{ marginBottom: 10 }}>About Us</span>
          <h1>AI Precision. Human Accountability.</h1>
          <p style={{ fontSize: '1.05rem' }}>
            {settings.COMPANY_LEGAL_NAME || 'Hiring as a Result'} was designed around a simple observation:
            hiring managers do not want 150 unvetted resumes, nor do they want opaque AI black boxes
            making final hiring judgments. They want three genuinely qualified, verified candidates ready
            for meaningful final interviews.
          </p>

          <div className="grid grid-2" style={{ marginTop: 28 }}>
            <div className="card">
              <h3>What AI Does</h3>
              <p style={{ fontSize: '0.92rem', marginBottom: 0 }}>
                Converts job descriptions into weighted scoring rubrics, resurfaces matching talent from
                the consented candidate pool, parses CVs, scores skills deterministically or via Google
                Gemini, and prepares targeted verification questions for human interviewers.
              </p>
            </div>
            <div className="card">
              <h3>What Humans Do</h3>
              <p style={{ fontSize: '0.92rem', marginBottom: 0 }}>
                Conduct real suitability validation—assessing communication clarity, motivation, project
                depth, compensation alignment, and work authorization—before signing off on the three
                candidates delivered to your company.
              </p>
            </div>
          </div>

          <div style={{ marginTop: 28, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate(ROUTES.PRICING)}>
              Explore Outcome Pricing
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate(ROUTES.CONTACT)}>
              Contact Our Team
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'faqs') {
    const faqs = [
      {
        q: 'How does "3 Qualified Candidates" work?',
        a: 'You submit a Role Request with must-have skills, salary band, and package preference. AI sources/resurfaces and screens applicants; a human validator conducts suitability checks and approves three finalists. Your shortlist is locked at 3 validated candidates so you never waste time reviewing unqualified noise.'
      },
      {
        q: 'Can AI auto-publish candidates directly to my shortlist?',
        a: 'No. By design, AI is strictly advisory. Every shortlisted candidate requires an explicit human validation scorecard and sign-off before entering your Shortlist Review Room.'
      },
      {
        q: 'How are fees calculated and paid?',
        a: 'Fees are deterministic based on your selected plan: fixed fee on 3-candidate shortlist delivery, percentage of agreed annual salary upon confirmed hire, or a hybrid combination. Invoices are generated automatically as PDFs and settled via bank transfer / ACH with Admin verification.'
      },
      {
        q: 'What if a candidate declines or misses objective must-have criteria?',
        a: 'Every shortlist includes a defined replacement guarantee window (14–30 days depending on plan). Notify our team via your Shortlist Room or Support and our validators will qualify a replacement.'
      },
      {
        q: 'How is candidate privacy protected?',
        a: 'Client companies can only view profiles and CVs for the 3 candidates officially published to their Shortlist. Unshortlisted or rejected applicants remain isolated from client access.'
      }
    ];

    return (
      <div className="section">
        <div className="container" style={{ maxWidth: 880 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <HelpCircle size={24} color="#1D4ED8" />
            <h1 style={{ margin: 0 }}>Frequently Asked Questions</h1>
          </div>
          <p style={{ marginBottom: 28 }}>Clear answers for hiring companies and candidates.</p>

          <div className="grid" style={{ gap: 14 }}>
            {faqs.map((item) => (
              <div key={item.q} className="card">
                <h3 style={{ fontSize: '1.05rem', marginBottom: 6 }}>{item.q}</h3>
                <p style={{ marginBottom: 0, fontSize: '0.92rem' }}>{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'contact') {
    return (
      <div className="section">
        <div className="container" style={{ maxWidth: 840 }}>
          <div className="grid grid-2" style={{ gap: 28, alignItems: 'start' }}>
            <div>
              <span className="badge badge-info" style={{ marginBottom: 8 }}>Support &amp; Inquiries</span>
              <h1>Contact Us</h1>
              <p>
                Have questions about a role request, shortlist replacement guarantee, invoice settlement,
                or candidate data rights? Send us a message and receive a tracked ticket reference.
              </p>
              <div className="card" style={{ marginTop: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Mail size={18} color="#1D4ED8" />
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Support Email</div>
                    <strong>{settings.SUPPORT_EMAIL || 'support@example.com'}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              {ticketId && (
                <div className="alert alert-success">
                  Thank you! Ticket <strong>{ticketId}</strong> has been created and confirmed via email.
                </div>
              )}
              <form onSubmit={handleSubmitSupport}>
                <div className="form-group">
                  <label className="form-label" htmlFor="sup-name">Your Name *</label>
                  <input
                    id="sup-name"
                    required
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="sup-email">Email Address *</label>
                  <input
                    id="sup-email"
                    type="email"
                    required
                    className="form-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="sup-subject">Subject *</label>
                  <input
                    id="sup-subject"
                    required
                    className="form-input"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Custom role requirements or data inquiry"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="sup-msg">Message *</label>
                  <textarea
                    id="sup-msg"
                    required
                    className="form-textarea"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={sending}>
                  {sending ? <span className="spinner" /> : <Send size={16} />}
                  Send Support Message
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'terms') {
    return (
      <div className="section">
        <div className="container" style={{ maxWidth: 840 }}>
          <h1>Terms &amp; Conditions</h1>
          <div className="card" style={{ marginTop: 18 }}>
            <h3>1. Service Scope</h3>
            <p>
              {settings.COMPANY_LEGAL_NAME || 'Hiring as a Result'} provides AI-assisted candidate sourcing
              and screening paired with human suitability validation to deliver three (3) qualified
              candidates per approved Role Request.
            </p>
            <h3>2. Fees &amp; Payment Milestones</h3>
            <p>
              Applicable fees depend on the package selected at Role Request submission: Shortlist Delivery
              fees become due upon publication of the 3-candidate shortlist; Success Hire fees become due
              upon candidate hire confirmation using the deterministic rate or salary percentage specified
              in the package.
            </p>
            <h3>3. Replacement Guarantee</h3>
            <p>
              If a shortlisted candidate withdraws prior to client interview or fails objective must-have
              criteria verified during the active guarantee window, a replacement finalist will be
              qualified at no additional shortlist fee.
            </p>
            <h3>4. Direct Engagement</h3>
            <p>
              Clients agree not to circumvent applicable hire fees by engaging introduced shortlist
              finalists outside the platform workflow during the active evaluation period.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section">
      <div className="container" style={{ maxWidth: 840 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <ShieldCheck size={24} color="#059669" />
          <h1 style={{ margin: 0 }}>Privacy Policy</h1>
        </div>
        <div className="card" style={{ marginTop: 18 }}>
          <h3>1. Data Storage &amp; Access Control</h3>
          <p>
            Account records, role requests, and candidate profiles are stored inside access-controlled
            Google Workspace storage (Google Sheets &amp; private Google Drive folders). Resumes and job
            descriptions are never published with public Drive links and are served only after backend
            role-based authorization.
          </p>
          <h3>2. Candidate Consent &amp; Tenant Isolation</h3>
          <p>
            Applicants provide explicit consent before entering role pipelines or the Talent Network.
            Hiring companies only receive access to the three validated candidates officially published
            to their shortlist.
          </p>
          <h3>3. AI Processing Transparency</h3>
          <p>
            Candidate profiles may be evaluated by Google Gemini AI solely for advisory rubric scoring
            and interview question preparation. Final shortlisting decisions are made by human
            validators.
          </p>
          <h3>4. Data Deletion Requests</h3>
          <p style={{ marginBottom: 0 }}>
            Candidates or clients may request profile export or removal at any time via the{' '}
            <button
              type="button"
              onClick={() => onNavigate(ROUTES.CONTACT)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                cursor: 'pointer',
                padding: 0,
                font: 'inherit',
                textDecoration: 'underline'
              }}
            >
              Contact &amp; Support page
            </button>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

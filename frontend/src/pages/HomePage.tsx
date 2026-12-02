import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cpu,
  Layers,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users
} from 'lucide-react';
import { ROUTES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/formatters';

interface HomePageProps {
  onNavigate: (route: string) => void;
  focusHowItWorks?: boolean;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, focusHowItWorks = false }) => {
  const { user, packages, settings, openJobs } = useAuth();
  const currency = settings.CURRENCY || 'USD';

  const primaryCtaRoute = user
    ? user.role === 'ADMIN'
      ? ROUTES.ADMIN_DASHBOARD
      : user.role === 'VALIDATOR'
        ? ROUTES.VALIDATOR_WORKBENCH
        : ROUTES.CLIENT_DASHBOARD
    : ROUTES.REGISTER;

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-eyebrow">
              <Sparkles size={15} />
              AI Sourcing &amp; Screening + Human Suitability Validation
            </div>
            <h1 className="hero-title">
              Request a Role. Receive <span style={{ color: 'var(--primary)' }}>3 Qualified Candidates</span>.
            </h1>
            <p className="hero-subtitle">
              Stop drowning in hundreds of unvetted resumes. Our AI engine sources, parses, and scores
              applicants against your rubric—then experienced human validators interview and verify
              suitability before delivering a shortlist of three interview-ready finalists.
            </p>
            <div className="hero-cta-row">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => onNavigate(primaryCtaRoute)}
              >
                {user ? 'Open My Workspace' : 'Request 3 Candidates'}
                <ArrowRight size={18} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={() => onNavigate(ROUTES.PRICING)}
              >
                View Outcome Pricing
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={() => onNavigate(ROUTES.OPEN_ROLES)}
              >
                Browse Open Roles ({openJobs.length})
              </button>
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 20,
                marginTop: 24,
                fontSize: '0.86rem',
                color: 'var(--muted)'
              }}
            >
              <span>
                <CheckCircle2 size={15} color="#059669" style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Fee per shortlist or successful hire
              </span>
              <span>
                <CheckCircle2 size={15} color="#059669" style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Zero unvetted resume dumps
              </span>
              <span>
                <CheckCircle2 size={15} color="#059669" style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Human sign-off on every finalist
              </span>
            </div>
          </div>

          {/* Workflow Structure Preview (explicitly labeled as sample deliverable layout) */}
          <div className="hero-visual-card" aria-label="Sample 3-Candidate Shortlist Deliverable Structure">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                  Deliverable Format Preview
                </div>
                <strong style={{ fontSize: '1.05rem' }}>Top-3 Validated Shortlist Room</strong>
              </div>
              <span className="badge badge-success">3 / 3 Validated</span>
            </div>

            {[
              { slot: 'Finalist #1', focus: 'AI Rubric Match + Human Technical & Culture Scorecard', tag: 'Interview Ready' },
              { slot: 'Finalist #2', focus: 'Verified Compensation Band, Notice Period & Work Auth', tag: 'Interview Ready' },
              { slot: 'Finalist #3', focus: 'Executive Pitch + Verified CV + Calendar Scheduling', tag: 'Interview Ready' }
            ].map((item, idx) => (
              <div
                key={idx}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '12px 14px',
                  marginBottom: idx < 2 ? 10 : 0,
                  background: 'var(--bg)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{item.slot}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{item.focus}</div>
                </div>
                <span className="badge badge-info">{item.tag}</span>
              </div>
            ))}

            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid var(--border)',
                fontSize: '0.78rem',
                color: 'var(--muted)',
                display: 'flex',
                justifyContent: 'space-between'
              }}
            >
              <span>Illustrative deliverable structure</span>
              <span className="mono">Replacement Guarantee</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className={`section ${focusHowItWorks ? 'section-surface' : ''}`} id="how-it-works">
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 40px' }}>
            <span className="badge badge-info" style={{ marginBottom: 10 }}>
              4-Step Delivery Pipeline
            </span>
            <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
              How AI Speed Meets Human Judgment
            </h2>
            <p>
              We separate high-volume sourcing and screening (done by AI) from nuanced suitability
              assessment (done by real human recruiters).
            </p>
          </div>

          <div className="grid grid-4">
            {[
              {
                icon: <ClipboardCheck size={22} color="#1D4ED8" />,
                step: '01. Role Intake',
                desc: 'Submit your must-have skills, salary band, and preferred fee model (Shortlist, Success Hire, or Hybrid).'
              },
              {
                icon: <Cpu size={22} color="#6D28D9" />,
                step: '02. AI Sourcing & Screening',
                desc: 'Gemini AI turns your JD into a 100-point rubric, resurfaces matching talent-pool candidates, and scores incoming CVs.'
              },
              {
                icon: <UserCheck size={22} color="#059669" />,
                step: '03. Human Validation',
                desc: 'A dedicated validator screens top contenders live, verifies compensation & work auth, and signs a structured scorecard.'
              },
              {
                icon: <Award size={22} color="#D97706" />,
                step: '04. 3 Finalists Delivered',
                desc: 'Review 3 polished dossiers in your Shortlist Room, request calendar interviews in one click, and pay only on outcome.'
              }
            ].map((card) => (
              <div className="card" key={card.step}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 10,
                    background: 'var(--surface-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 14
                  }}
                >
                  {card.icon}
                </div>
                <h3 style={{ fontSize: '1.05rem' }}>{card.step}</h3>
                <p style={{ fontSize: '0.9rem', marginBottom: 0 }}>{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits & Differentiators */}
      <section className="section section-surface">
        <div className="container">
          <div className="grid grid-2" style={{ alignItems: 'center', gap: 36 }}>
            <div>
              <span className="badge badge-success" style={{ marginBottom: 10 }}>
                Why Companies Switch
              </span>
              <h2 style={{ fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)' }}>
                Built for Hiring Managers Who Value Time &amp; Signal
              </h2>
              <p>
                Job boards flood your inbox with unscreened applicants. Traditional agencies charge
                heavy retainers regardless of shortlist quality. Hiring as a Result aligns fees with
                verified results.
              </p>
              <div className="grid" style={{ gap: 14, marginTop: 20 }}>
                {[
                  {
                    icon: <Layers size={18} color="#1D4ED8" />,
                    title: 'Strict 3-Candidate Focus',
                    body: 'Every shortlist contains exactly three validated candidates—never bloated lists of 25 raw resumes.'
                  },
                  {
                    icon: <ShieldCheck size={18} color="#059669" />,
                    title: 'Mandatory Human Gate',
                    body: 'AI never auto-delivers a candidate to you. A human validator must approve technical, communication, and cultural fit.'
                  },
                  {
                    icon: <Clock size={18} color="#D97706" />,
                    title: 'Deterministic Billing & Replacement Window',
                    body: 'Transparent fees calculated upfront with clear guarantee periods if a finalist withdraws.'
                  }
                ].map((b) => (
                  <div key={b.title} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ marginTop: 3 }}>{b.icon}</div>
                    <div>
                      <strong style={{ display: 'block', marginBottom: 2 }}>{b.title}</strong>
                      <span style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>{b.body}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pricing Highlights */}
            <div className="card" style={{ background: 'var(--bg)' }}>
              <h3 style={{ marginBottom: 6 }}>Outcome-Based Fee Plans</h3>
              <p style={{ fontSize: '0.9rem', marginBottom: 18 }}>
                Choose the commercial model that fits your hiring budget per role.
              </p>
              {packages.length === 0 ? (
                <p style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>
                  Connect the backend to load live configured packages, or open the interactive Fee
                  Calculator on the Pricing page.
                </p>
              ) : (
                <div className="grid" style={{ gap: 12 }}>
                  {packages.map((pkg) => (
                    <div
                      key={pkg.packageId}
                      style={{
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        padding: 14,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12
                      }}
                    >
                      <div>
                        <strong>{pkg.name}</strong>
                        <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                          {pkg.guaranteeDays}-day guarantee
                        </div>
                      </div>
                      <div className="mono" style={{ textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                        {pkg.shortlistFee > 0 && <div>{formatCurrency(pkg.shortlistFee, currency)} shortlist</div>}
                        {pkg.hireSalaryPct > 0 && <div>{pkg.hireSalaryPct}% on hire</div>}
                        {pkg.hireFixedFee > 0 && <div>{formatCurrency(pkg.hireFixedFee, currency)} on hire</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 16 }}
                onClick={() => onNavigate(ROUTES.PRICING)}
              >
                Open Interactive Fee Calculator
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Placeholder Testimonials Section */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 32px' }}>
            <span className="badge badge-neutral" style={{ marginBottom: 8 }}>
              Customer Feedback Slots (Placeholder Until Verified Reviews Publish)
            </span>
            <h2>Built for Measurable Hiring Outcomes</h2>
            <p style={{ fontSize: '0.92rem' }}>
              We never publish fabricated testimonials. Verified client reviews will appear in these
              slots as placements complete.
            </p>
          </div>

          <div className="grid grid-3">
            {[1, 2, 3].map((slot) => (
              <div key={slot} className="card" style={{ borderStyle: 'dashed' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <Users size={16} color="#64748B" />
                  <span className="badge badge-neutral">Verified Client Slot #{slot}</span>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--muted)', fontStyle: 'italic' }}>
                  “[Placeholder] Reserved for verified hiring manager feedback after completing a
                  3-candidate shortlist or hire placement.”
                </p>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                  Company &bull; Role &bull; Turnaround Metric
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Snapshot & Bottom CTA */}
      <section className="section section-surface">
        <div className="container">
          <div className="grid grid-2" style={{ gap: 28, alignItems: 'start' }}>
            <div>
              <h2>Common Questions</h2>
              <div className="grid" style={{ gap: 14, marginTop: 16 }}>
                <div className="card">
                  <strong>Why exactly three candidates?</strong>
                  <p style={{ fontSize: '0.88rem', marginBottom: 0, marginTop: 4 }}>
                    Three deeply validated finalists give your hiring team real choice without
                    calendar fatigue. Each candidate has already passed AI rubric scoring and a live
                    human validation check.
                  </p>
                </div>
                <div className="card">
                  <strong>What happens if a shortlisted candidate withdraws?</strong>
                  <p style={{ fontSize: '0.88rem', marginBottom: 0, marginTop: 4 }}>
                    Shortlists carry a clear replacement guarantee window ({packages[0]?.guaranteeDays || 14}–30 days
                    depending on plan) so you are protected against unexpected drops.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 14 }}
                onClick={() => onNavigate(ROUTES.FAQS)}
              >
                Read All FAQs
              </button>
            </div>

            <div className="card" style={{ background: 'var(--ink)', color: '#FFFFFF', padding: 32 }}>
              <h2 style={{ color: '#FFFFFF', marginBottom: 10 }}>Ready for Your Top 3?</h2>
              <p style={{ color: '#CBD5E1', marginBottom: 22 }}>
                Register your company in under 60 seconds, upload a job description, and let AI +
                human validators assemble your shortlist.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <button
                  type="button"
                  className="btn btn-emerald btn-lg"
                  onClick={() => onNavigate(primaryCtaRoute)}
                >
                  {user ? 'Go to Dashboard' : 'Start Role Request'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-lg"
                  onClick={() => onNavigate(ROUTES.CONTACT)}
                >
                  Talk to Our Team
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

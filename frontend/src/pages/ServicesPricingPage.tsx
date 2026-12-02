import React, { useEffect, useState } from 'react';
import { Calculator, Check, Share2, ShieldCheck } from 'lucide-react';
import { ROUTES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { ServicePackage } from '../types';
import { buildShareUrls, calculateFeePreview, formatCurrency } from '../utils/formatters';

interface ServicesPricingPageProps {
  onNavigate: (route: string) => void;
}

export const ServicesPricingPage: React.FC<ServicesPricingPageProps> = ({ onNavigate }) => {
  const { user, packages, settings, company } = useAuth();
  const currency = settings.CURRENCY || 'USD';

  const [selectedPkgId, setSelectedPkgId] = useState<string>('');
  const [salaryInput, setSalaryInput] = useState<number>(100000);
  const [creditInput, setCreditInput] = useState<number>(company?.creditBalance || 0);

  useEffect(() => {
    if (packages.length > 0 && !selectedPkgId) {
      setSelectedPkgId(packages[0].packageId);
    }
  }, [packages, selectedPkgId]);

  useEffect(() => {
    if (company?.creditBalance !== undefined) {
      setCreditInput(Number(company.creditBalance) || 0);
    }
  }, [company]);

  const activePkg: ServicePackage | undefined = packages.find((p) => p.packageId === selectedPkgId) || packages[0];

  const shortlistQuote = activePkg
    ? calculateFeePreview(activePkg, 'SHORTLIST_DELIVERY', salaryInput, creditInput)
    : { baseAmount: 0, creditApplied: 0, totalAmount: 0 };

  const remainingCreditAfterShortlist = Math.max(0, creditInput - shortlistQuote.creditApplied);
  const hireQuote = activePkg
    ? calculateFeePreview(activePkg, 'HIRE_COMPLETION', salaryInput, remainingCreditAfterShortlist)
    : { baseAmount: 0, creditApplied: 0, totalAmount: 0 };

  const totalNet = Math.round((shortlistQuote.totalAmount + hireQuote.totalAmount) * 100) / 100;
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareLinks = buildShareUrls('Hiring as a Result — Outcome-Based Talent Shortlisting Pricing', shareUrl);

  const ctaRoute = user ? ROUTES.CLIENT_DASHBOARD : ROUTES.REGISTER;

  return (
    <div className="section">
      <div className="container">
        <div style={{ textAlign: 'center', maxWidth: 700, margin: '0 auto 42px' }}>
          <span className="badge badge-info" style={{ marginBottom: 10 }}>
            Transparent Outcome Pricing
          </span>
          <h1 style={{ fontSize: 'clamp(1.8rem, 3.4vw, 2.6rem)' }}>
            Pay Per Validated Shortlist or Successful Hire
          </h1>
          <p>
            Every plan includes AI rubric generation, AI CV screening, live human suitability
            validation, and exactly three qualified candidates. Zero hidden retainers.
          </p>
        </div>

        {/* Service Offering Cards */}
        {packages.length === 0 ? (
          <div className="alert alert-info" style={{ maxWidth: 720, margin: '0 auto 32px' }}>
            No active service packages loaded yet. Connect your Google Apps Script backend to display live package rates.
          </div>
        ) : (
          <div className="grid grid-3" style={{ marginBottom: 48 }}>
            {packages.map((pkg) => {
              const isSelected = activePkg?.packageId === pkg.packageId;
              return (
                <div
                  key={pkg.packageId}
                  className={`card ${isSelected ? 'card-highlight' : ''}`}
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span className="badge badge-neutral">{pkg.modelType.replace('_', ' ')}</span>
                      <span className="badge badge-success">{pkg.guaranteeDays}-Day Guarantee</span>
                    </div>
                    <h3 style={{ fontSize: '1.25rem' }}>{pkg.name}</h3>
                    <div style={{ margin: '14px 0', fontSize: '1.35rem', fontWeight: 800 }} className="mono">
                      {Number(pkg.shortlistFee) > 0 && (
                        <div>{formatCurrency(pkg.shortlistFee, currency)} <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--muted)' }}>/ shortlist</span></div>
                      )}
                      {Number(pkg.hireSalaryPct) > 0 && (
                        <div>{pkg.hireSalaryPct}% <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--muted)' }}>of annual base salary on hire</span></div>
                      )}
                      {Number(pkg.hireFixedFee) > 0 && (
                        <div>{formatCurrency(pkg.hireFixedFee, currency)} <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--muted)' }}>fixed hire fee</span></div>
                      )}
                    </div>
                    <p style={{ fontSize: '0.9rem' }}>{pkg.description}</p>
                    <ul style={{ listStyle: 'none', padding: 0, margin: '14px 0 20px', fontSize: '0.87rem' }}>
                      <li style={{ marginBottom: 6 }}>
                        <Check size={15} color="#059669" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                        3 Human-Validated Candidate Dossiers
                      </li>
                      <li style={{ marginBottom: 6 }}>
                        <Check size={15} color="#059669" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                        AI Rubric &amp; Screening Breakdown
                      </li>
                      <li>
                        <Check size={15} color="#059669" style={{ verticalAlign: 'middle', marginRight: 6 }} />
                        Calendar Interview Coordination
                      </li>
                    </ul>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onNavigate(ctaRoute)}
                    >
                      Select {pkg.name}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedPkgId(pkg.packageId)}
                    >
                      Simulate in Calculator
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Deterministic Fee Calculator */}
        {activePkg && (
          <div className="card" style={{ marginBottom: 42 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Calculator size={22} color="#1D4ED8" />
              <h2 style={{ margin: 0 }}>Deterministic Fee Calculator</h2>
            </div>

            <div className="grid grid-3" style={{ gap: 20 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="calc-pkg">Service Plan</label>
                <select
                  id="calc-pkg"
                  className="form-select"
                  value={activePkg.packageId}
                  onChange={(e) => setSelectedPkgId(e.target.value)}
                >
                  {packages.map((p) => (
                    <option key={p.packageId} value={p.packageId}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="calc-salary">
                  Estimated Annual Base Salary ({currency})
                </label>
                <input
                  id="calc-salary"
                  type="number"
                  min={0}
                  step={1000}
                  className="form-input"
                  value={salaryInput}
                  onChange={(e) => setSalaryInput(Math.max(0, Number(e.target.value) || 0))}
                />
                <span className="form-hint">Used only when calculating salary-percentage hire fees.</span>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="calc-credit">
                  Available Referral Credit ({currency})
                </label>
                <input
                  id="calc-credit"
                  type="number"
                  min={0}
                  step={50}
                  className="form-input"
                  value={creditInput}
                  onChange={(e) => setCreditInput(Math.max(0, Number(e.target.value) || 0))}
                />
                <span className="form-hint">
                  Earn {formatCurrency(settings.REFERRAL_REWARD_AMOUNT || 250, currency)} per referred client.
                </span>
              </div>
            </div>

            <div
              className="grid grid-4"
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 18,
                marginTop: 8
              }}
            >
              <div>
                <div className="kpi-label">1. On Shortlist Delivery</div>
                <div className="kpi-value mono" style={{ fontSize: '1.35rem' }}>
                  {formatCurrency(shortlistQuote.totalAmount, currency)}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                  Base {formatCurrency(shortlistQuote.baseAmount, currency)} &minus; Credit{' '}
                  {formatCurrency(shortlistQuote.creditApplied, currency)}
                </div>
              </div>
              <div>
                <div className="kpi-label">2. On Confirmed Hire</div>
                <div className="kpi-value mono" style={{ fontSize: '1.35rem' }}>
                  {formatCurrency(hireQuote.totalAmount, currency)}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                  Base {formatCurrency(hireQuote.baseAmount, currency)} &minus; Credit{' '}
                  {formatCurrency(hireQuote.creditApplied, currency)}
                </div>
              </div>
              <div>
                <div className="kpi-label">Total Net Outcome Fee</div>
                <div className="kpi-value mono" style={{ fontSize: '1.35rem', color: 'var(--primary)' }}>
                  {formatCurrency(totalNet, currency)}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Deterministic total</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => onNavigate(ctaRoute)}
                >
                  Start Role Request
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Scope, Guarantee & Social Sharing */}
        <div className="grid grid-2" style={{ gap: 24 }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <ShieldCheck size={20} color="#059669" />
              <h3 style={{ margin: 0 }}>Scope &amp; Replacement Guarantee</h3>
            </div>
            <p style={{ fontSize: '0.9rem' }}>
              Each role request covers sourcing, AI screening, and live human validation for one
              position. Invoices are issued automatically with PDF documentation and settled via bank
              transfer / ACH within {settings.INVOICE_DUE_DAYS || 14} days.
            </p>
            <p style={{ fontSize: '0.9rem', marginBottom: 0 }}>
              If any shortlisted candidate withdraws before interviews or fails objective must-have
              rubric criteria within your plan’s guarantee window, our validators supply a qualified
              replacement at no extra shortlist fee.
            </p>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <Share2 size={20} color="#1D4ED8" />
              <h3 style={{ margin: 0 }}>Share With Your Hiring Team</h3>
            </div>
            <p style={{ fontSize: '0.9rem' }}>
              Sharing pricing with founders, department heads, or People Ops? Send a direct link:
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <a href={shareLinks.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                Share on LinkedIn
              </a>
              <a href={shareLinks.x} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                Share on X
              </a>
              <a href={shareLinks.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                WhatsApp
              </a>
              <a href={shareLinks.email} className="btn btn-secondary btn-sm">
                Email
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

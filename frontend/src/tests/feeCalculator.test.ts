import { ServicePackage } from '../types';
import { buildShareUrls, calculateFeePreview, formatCurrency, parseJsonSafe } from '../utils/formatters';

function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`[FAIL] ${label}: expected "${String(expected)}", got "${String(actual)}"`);
  }
}

function assertTrue(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`[FAIL] ${label}: expected condition to be true`);
  }
}

const pkgShortlist: ServicePackage = {
  packageId: 'PKG_SHORTLIST',
  name: 'Shortlist Delivery',
  modelType: 'SHORTLIST',
  shortlistFee: 1500,
  hireFixedFee: 0,
  hireSalaryPct: 0,
  guaranteeDays: 14,
  description: 'Fixed shortlist fee',
  isActive: true
};

const pkgSuccessHire: ServicePackage = {
  packageId: 'PKG_SUCCESS_HIRE',
  name: 'Success Hire Outcome',
  modelType: 'SUCCESS_HIRE',
  shortlistFee: 0,
  hireFixedFee: 0,
  hireSalaryPct: 15,
  guaranteeDays: 30,
  description: '15% on hire',
  isActive: true
};

const pkgHybrid: ServicePackage = {
  packageId: 'PKG_HYBRID',
  name: 'Hybrid Result Plan',
  modelType: 'HYBRID',
  shortlistFee: 500,
  hireFixedFee: 0,
  hireSalaryPct: 10,
  guaranteeDays: 30,
  description: 'Hybrid plan',
  isActive: true
};

const pkgFixedHire: ServicePackage = {
  packageId: 'PKG_FIXED_HIRE',
  name: 'Fixed Hire Plan',
  modelType: 'SUCCESS_HIRE',
  shortlistFee: 0,
  hireFixedFee: 3000,
  hireSalaryPct: 0,
  guaranteeDays: 30,
  description: 'Fixed hire fee',
  isActive: true
};

// 1. Shortlist Package with Referral Credit
const r1 = calculateFeePreview(pkgShortlist, 'SHORTLIST_DELIVERY', 100000, 250);
assertEqual(r1.baseAmount, 1500, 'Shortlist baseAmount');
assertEqual(r1.creditApplied, 250, 'Shortlist creditApplied');
assertEqual(r1.totalAmount, 1250, 'Shortlist totalAmount');

// 2. Success Hire Package (0 on Shortlist, 15% on Hire)
const r2a = calculateFeePreview(pkgSuccessHire, 'SHORTLIST_DELIVERY', 120000, 250);
assertEqual(r2a.totalAmount, 0, 'Success Hire shortlist fee must be 0');
assertEqual(r2a.creditApplied, 0, 'No credit consumed when fee is 0');

const r2b = calculateFeePreview(pkgSuccessHire, 'HIRE_COMPLETION', 120000, 250);
assertEqual(r2b.baseAmount, 18000, 'Success Hire 15% of 120000');
assertEqual(r2b.creditApplied, 250, 'Success Hire creditApplied');
assertEqual(r2b.totalAmount, 17750, 'Success Hire net total');

// 3. Hybrid Package + Credit Cap Protection
const r3 = calculateFeePreview(pkgHybrid, 'SHORTLIST_DELIVERY', 90000, 900);
assertEqual(r3.baseAmount, 500, 'Hybrid shortlist base');
assertEqual(r3.creditApplied, 500, 'Credit capped at baseAmount');
assertEqual(r3.totalAmount, 0, 'Total floored at 0');

// 4. Fixed Hire Fee Package
const r4 = calculateFeePreview(pkgFixedHire, 'HIRE_COMPLETION', 150000, 500);
assertEqual(r4.baseAmount, 3000, 'Fixed hire base');
assertEqual(r4.totalAmount, 2500, 'Fixed hire net');

// 5. Rounding Precision Check
const r5 = calculateFeePreview({ ...pkgSuccessHire, hireSalaryPct: 12.5 }, 'HIRE_COMPLETION', 95555, 0);
assertEqual(r5.baseAmount, 11944.38, 'Deterministic 2-decimal rounding');

// 6. Share URLs & JSON Fallback
const shares = buildShareUrls('Senior Engineer Role', 'https://example.com/#/roles');
assertTrue(shares.linkedin.includes('linkedin.com/sharing'), 'LinkedIn share URL');
assertTrue(shares.whatsapp.includes('wa.me'), 'WhatsApp share URL');

const fallbackObj = parseJsonSafe('{invalid json', { ok: false });
assertEqual(fallbackObj.ok, false, 'parseJsonSafe handles corrupt input');

assertTrue(formatCurrency(1500, 'USD').includes('1,500'), 'formatCurrency USD formatting');

console.log('ALL FRONTEND DETERMINISTIC TESTS PASSED (8/8)');

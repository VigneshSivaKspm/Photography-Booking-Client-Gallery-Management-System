import type { InvoiceLine, QuotationItem, EquipmentReservation, ShootSession } from './types';

/**
 * Decimal-safe rounding to integer paise then back to rupees.
 */
export function roundINR(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function calculateLineAmount(quantity: number, unitPrice: number, discount = 0): {
  gross: number;
  validatedDiscount: number;
  net: number;
} {
  const safeQty = Math.max(0, Number.isFinite(quantity) ? quantity : 0);
  const safePrice = Math.max(0, Number.isFinite(unitPrice) ? unitPrice : 0);
  const grossPaise = Math.round(safeQty * safePrice * 100);
  const rawDiscountPaise = Math.round(Math.max(0, Number.isFinite(discount) ? discount : 0) * 100);
  const validatedDiscountPaise = Math.min(rawDiscountPaise, grossPaise);
  const netPaise = grossPaise - validatedDiscountPaise;
  return {
    gross: grossPaise / 100,
    validatedDiscount: validatedDiscountPaise / 100,
    net: netPaise / 100,
  };
}

export function calculateDocumentTotals(
  lines: Array<Pick<InvoiceLine, 'quantity' | 'unitPrice' | 'discount'> | Pick<QuotationItem, 'quantity' | 'unitPrice' | 'discount'>>,
  taxRate: number
): {
  subtotal: number;
  discountTotal: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
} {
  let grossPaise = 0;
  let discountPaise = 0;
  for (const line of lines) {
    const calc = calculateLineAmount(line.quantity, line.unitPrice, line.discount);
    grossPaise += Math.round(calc.gross * 100);
    discountPaise += Math.round(calc.validatedDiscount * 100);
  }
  const taxablePaise = Math.max(0, grossPaise - discountPaise);
  const safeTaxRate = Math.max(0, Math.min(100, Number.isFinite(taxRate) ? taxRate : 0));
  const taxPaise = Math.round((taxablePaise * safeTaxRate) / 100);
  const totalPaise = taxablePaise + taxPaise;
  return {
    subtotal: grossPaise / 100,
    discountTotal: discountPaise / 100,
    taxableAmount: taxablePaise / 100,
    taxAmount: taxPaise / 100,
    totalAmount: totalPaise / 100,
  };
}

export function calculateOutstandingBalance(totalAmount: number, paidAmount: number, creditedAmount = 0): number {
  const totalPaise = Math.round(Math.max(0, totalAmount) * 100);
  const paidPaise = Math.round(Math.max(0, paidAmount) * 100);
  const creditPaise = Math.round(Math.max(0, creditedAmount) * 100);
  return Math.max(0, totalPaise - paidPaise - creditPaise) / 100;
}

export function calculateProjectProfit(netRevenue: number, directCosts: number): {
  grossProfit: number;
  grossMargin: number;
} {
  const revPaise = Math.round(netRevenue * 100);
  const costPaise = Math.round(Math.max(0, directCosts) * 100);
  const profitPaise = revPaise - costPaise;
  const grossMargin = revPaise > 0 ? Math.round((profitPaise / revPaise) * 1000) / 10 : 0;
  return {
    grossProfit: profitPaise / 100,
    grossMargin,
  };
}

export function calculateEligibleRefund(recordedPaid: number, approvedCharges: number): number {
  return Math.max(0, roundINR(Math.max(0, recordedPaid) - Math.max(0, approvedCharges)));
}

export function calculatePayroll(basic: number, allowances: number, incentives: number, deductions: number): {
  grossPay: number;
  netPay: number;
} {
  const grossPay = roundINR(Math.max(0, basic) + Math.max(0, allowances) + Math.max(0, incentives));
  const netPay = Math.max(0, roundINR(grossPay - Math.max(0, deductions)));
  return { grossPay, netPay };
}

export function validateSelectionAddition(
  currentSelected: string[],
  mediaId: string,
  selectionLimit: number
): { allowed: boolean; reason?: string } {
  if (currentSelected.includes(mediaId)) {
    return { allowed: false, reason: 'This image is already selected.' };
  }
  if (selectionLimit > 0 && currentSelected.length >= selectionLimit) {
    return { allowed: false, reason: `Selection limit of ${selectionLimit} images has been reached.` };
  }
  return { allowed: true };
}

export function hasDateOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  if (!startA || !endA || !startB || !endB) return false;
  return startA <= endB && startB <= endA;
}

export function findEquipmentConflicts(
  existing: EquipmentReservation[],
  candidate: { equipmentId: string; startDate: string; endDate: string; quantity: number; ignoreId?: string },
  availableStock: number
): EquipmentReservation[] {
  const overlapping = existing.filter(
    (r) =>
      r.id !== candidate.ignoreId &&
      r.equipmentId === candidate.equipmentId &&
      r.status !== 'Returned' &&
      r.status !== 'Cancelled' &&
      hasDateOverlap(r.startDate, r.endDate, candidate.startDate, candidate.endDate)
  );
  const reservedQty = overlapping.reduce((acc, r) => acc + r.quantity, 0);
  if (reservedQty + candidate.quantity > availableStock) {
    return overlapping;
  }
  return [];
}

export function findPhotographerConflicts(
  sessions: ShootSession[],
  candidate: { photographerName: string; date: string; startTime: string; endTime: string; ignoreId?: string }
): ShootSession[] {
  return sessions.filter((s) => {
    if (s.id === candidate.ignoreId) return false;
    if (s.status === 'Cancelled' || s.status === 'Completed') return false;
    if (s.photographerName !== candidate.photographerName) return false;
    if (s.date !== candidate.date) return false;
    return s.startTime < candidate.endTime && candidate.startTime < s.endTime;
  });
}

export function calculateProjectProgress(milestones: {
  shootCompleted: boolean;
  mediaImported: boolean;
  editingComplete: boolean;
  galleryPrepared: boolean;
  selectionSubmitted: boolean;
  albumApproved: boolean;
  delivered: boolean;
}): number {
  const values = Object.values(milestones);
  const done = values.filter(Boolean).length;
  return Math.round((done / values.length) * 100);
}

export function validateMediaFile(
  file: { name: string; type: string; size: number },
  maxSizeMB = 15
): { valid: boolean; reason?: string } {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      reason: `Unsupported format (${file.type || file.name}). Please import JPEG, PNG, or WebP demonstration files.`,
    };
  }
  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      reason: `File "${file.name}" exceeds the configured ${maxSizeMB} MB browser storage limit.`,
    };
  }
  return { valid: true };
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  errors: string[];
  summary?: { version: string; schemaVersion: number; tableCounts: Record<string, number> };
} {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Backup file is not a valid JSON object.'] };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.appVersion !== 'string') errors.push('Missing application version metadata.');
  if (typeof obj.schemaVersion !== 'number') errors.push('Missing schema version number.');
  if (!obj.tables || typeof obj.tables !== 'object') {
    errors.push('Missing backup tables payload.');
  } else {
    const tables = obj.tables as Record<string, unknown>;
    const required = ['clients', 'bookings', 'projects', 'galleries', 'invoices'];
    for (const key of required) {
      if (!Array.isArray(tables[key])) {
        errors.push(`Table "${key}" is missing or malformed.`);
      }
    }
    if (errors.length === 0) {
      const tableCounts: Record<string, number> = {};
      for (const [k, v] of Object.entries(tables)) {
        if (Array.isArray(v)) tableCounts[k] = v.length;
      }
      return {
        valid: true,
        errors: [],
        summary: {
          version: obj.appVersion as string,
          schemaVersion: obj.schemaVersion as number,
          tableCounts,
        },
      };
    }
  }
  return { valid: false, errors };
}

export function formatRefNumber(prefix: string, year: number, seq: number, padLength = 5, includeYear = true): string {
  const padded = String(seq).padStart(padLength, '0');
  return includeYear ? `${prefix}-${year}-${padded}` : `${prefix}-${padded}`;
}

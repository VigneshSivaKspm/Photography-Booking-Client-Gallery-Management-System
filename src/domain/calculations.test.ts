import { describe, it, expect } from 'vitest';
import {
  calculateLineAmount,
  calculateDocumentTotals,
  calculateOutstandingBalance,
  calculateProjectProfit,
  calculateEligibleRefund,
  calculatePayroll,
  validateSelectionAddition,
  findEquipmentConflicts,
  findPhotographerConflicts,
  validateMediaFile,
  validateBackupPayload,
  formatRefNumber,
} from './calculations';

describe('LEO Studio CRM Domain Logic', () => {
  it('formats reference numbers with and without year', () => {
    expect(formatRefNumber('BK', 2026, 12, 5, true)).toBe('BK-2026-00012');
    expect(formatRefNumber('LEAD', 2026, 7, 6, false)).toBe('LEAD-000007');
  });

  it('calculates line amounts and clamps discounts safely', () => {
    expect(calculateLineAmount(2, 1000, 250)).toEqual({ gross: 2000, validatedDiscount: 250, net: 1750 });
    expect(calculateLineAmount(1, 500, 999)).toEqual({ gross: 500, validatedDiscount: 500, net: 0 });
  });

  it('calculates invoice & quotation totals using integer-paise safety', () => {
    const res = calculateDocumentTotals([{ quantity: 1, unitPrice: 100000, discount: 10000 }], 18);
    expect(res.subtotal).toBe(100000);
    expect(res.discountTotal).toBe(10000);
    expect(res.taxableAmount).toBe(90000);
    expect(res.taxAmount).toBe(16200);
    expect(res.totalAmount).toBe(106200);
  });

  it('computes outstanding balance without going negative', () => {
    expect(calculateOutstandingBalance(100000, 35000, 5000)).toBe(60000);
    expect(calculateOutstandingBalance(10000, 15000)).toBe(0);
  });

  it('computes project profit and gross margin accurately', () => {
    expect(calculateProjectProfit(100000, 30000)).toEqual({ grossProfit: 70000, grossMargin: 70 });
    expect(calculateProjectProfit(0, 5000)).toEqual({ grossProfit: -5000, grossMargin: 0 });
  });

  it('computes eligible refunds and payroll net pay', () => {
    expect(calculateEligibleRefund(20000, 5000)).toBe(15000);
    expect(calculateEligibleRefund(5000, 8000)).toBe(0);
    expect(calculatePayroll(30000, 5000, 2000, 1500)).toEqual({ grossPay: 37000, netPay: 35500 });
  });

  it('enforces photo selection limit and prevents duplicates', () => {
    expect(validateSelectionAddition(['a', 'b'], 'a', 5).allowed).toBe(false);
    expect(validateSelectionAddition(['a', 'b', 'c'], 'd', 3).allowed).toBe(false);
    expect(validateSelectionAddition(['a', 'b'], 'c', 3).allowed).toBe(true);
  });

  it('detects equipment reservation conflicts', () => {
    const existing = [
      {
        id: 'r1',
        projectId: 'p1',
        projectTitle: 'Wedding A',
        equipmentId: 'eq1',
        equipmentName: 'A7R V',
        quantity: 1,
        assignedTo: 'Karthik',
        startDate: '2026-12-20',
        endDate: '2026-12-22',
        pickupLocation: 'Erode',
        returnDeadline: '2026-12-23',
        status: 'Reserved' as const,
        notes: '',
      },
    ];
    expect(findEquipmentConflicts(existing, { equipmentId: 'eq1', startDate: '2026-12-21', endDate: '2026-12-24', quantity: 1 }, 1).length).toBe(1);
    expect(findEquipmentConflicts(existing, { equipmentId: 'eq1', startDate: '2026-12-25', endDate: '2026-12-26', quantity: 1 }, 1).length).toBe(0);
  });

  it('detects overlapping photographer shoot assignments', () => {
    const sessions = [
      {
        id: 's1',
        refNo: 'SH-1',
        projectId: 'p1',
        projectTitle: 'Wedding',
        clientName: 'A',
        branchId: 'br-erode',
        category: 'Wedding' as const,
        title: 'Ceremony',
        date: '2026-12-20',
        startTime: '09:00',
        endTime: '13:00',
        setupMinutes: 30,
        travelMinutes: 30,
        location: 'Hall',
        photographerName: 'Karthikeya Vel',
        equipmentSummary: '',
        status: 'Scheduled' as const,
        notes: '',
      },
    ];
    expect(findPhotographerConflicts(sessions, { photographerName: 'Karthikeya Vel', date: '2026-12-20', startTime: '11:00', endTime: '15:00' }).length).toBe(1);
    expect(findPhotographerConflicts(sessions, { photographerName: 'Karthikeya Vel', date: '2026-12-20', startTime: '14:00', endTime: '17:00' }).length).toBe(0);
  });

  it('validates media uploads and backup JSON payloads', () => {
    expect(validateMediaFile({ name: 'test.jpg', type: 'image/jpeg', size: 1024 }).valid).toBe(true);
    expect(validateMediaFile({ name: 'raw.cr3', type: 'application/octet-stream', size: 1024 }).valid).toBe(false);
    expect(validateBackupPayload({ nope: true }).valid).toBe(false);
    expect(
      validateBackupPayload({
        appVersion: '1.0.0',
        schemaVersion: 1,
        tables: { clients: [], bookings: [], projects: [], galleries: [], invoices: [] },
      }).valid
    ).toBe(true);
  });
});

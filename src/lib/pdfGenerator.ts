import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BRANDING } from '@/domain/constants';
import { formatDate, formatINR } from '@/lib/utils';
import type { AlbumOrder, Invoice, PaymentRecord, Quotation, Booking } from '@/domain/types';

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(BRANDING.logoLocal);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function createBrandedPDF(title: string, refNo: string, subtitle?: string) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Subtle demo watermark
  doc.saveGraphicsState();
  doc.setTextColor(225, 220, 214);
  doc.setFontSize(34);
  doc.text('DEMONSTRATION DOCUMENT', w / 2, h / 2, { align: 'center', angle: 32 });
  doc.restoreGraphicsState();

  // Header band
  doc.setFillColor(36, 36, 37);
  doc.rect(0, 0, w, 84, 'F');

  const logo = await loadLogoDataUrl();
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 36, 20, 44, 44);
    } catch {
      // Ignore logo decode error in headless environments
    }
  }

  doc.setTextColor(245, 242, 237);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('LEO Creative Studios — Demo', logo ? 92 : 36, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(217, 177, 131);
  doc.text(BRANDING.productTagline, logo ? 92 : 36, 54);

  doc.setTextColor(245, 242, 237);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(title, w - 36, 38, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(187, 182, 175);
  doc.text(`Ref: ${refNo}`, w - 36, 54, { align: 'right' });
  if (subtitle) {
    doc.text(subtitle, w - 36, 68, { align: 'right' });
  }

  // Footer
  doc.setDrawColor(227, 224, 218);
  doc.line(36, h - 42, w - 36, h - 42);
  doc.setFontSize(8);
  doc.setTextColor(130, 126, 121);
  doc.text('Powered by Legendary One · https://www.legendaryone.in/ · Fictional Demonstration Data', 36, h - 26);
  doc.text('Generated locally', w - 36, h - 26, { align: 'right' });

  return doc;
}

export async function generateQuotationPDF(q: Quotation) {
  const doc = await createBrandedPDF('PHOTOGRAPHY QUOTATION', q.refNo, `Valid until: ${formatDate(q.validUntil)}`);
  doc.setTextColor(41, 40, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Prepared For', 36, 114);
  doc.setFont('helvetica', 'normal');
  doc.text(q.clientName, 36, 130);
  doc.text(`Category: ${q.category}`, 36, 144);
  doc.text(`Shoot Date: ${formatDate(q.shootDate)} (${q.shootDays} day(s))`, 36, 158);
  doc.text(`Status: ${q.status}`, 36, 172);

  autoTable(doc, {
    startY: 192,
    head: [['Service / Item', 'Qty', 'Unit Price (INR)', 'Discount', 'Line Total']],
    body: q.items.map((item) => [
      item.label,
      String(item.quantity),
      formatINR(item.unitPrice),
      formatINR(item.discount),
      formatINR(Math.max(0, item.quantity * item.unitPrice - item.discount)),
    ]),
    headStyles: { fillColor: [139, 101, 61] },
    styles: { fontSize: 9 },
    margin: { left: 36, right: 36 },
  });

  const endY = (doc as any).lastAutoTable.finalY + 20;
  doc.setFontSize(10);
  doc.text(`Subtotal: ${formatINR(q.subtotal)}`, 559, endY, { align: 'right' });
  doc.text(`Discount: -${formatINR(q.discountTotal)}`, 559, endY + 16, { align: 'right' });
  doc.text(`Tax (${q.taxRate}% Demo): ${formatINR(q.taxAmount)}`, 559, endY + 32, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Estimated Total: ${formatINR(q.totalAmount)}`, 559, endY + 52, { align: 'right' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Suggested Booking Advance: ${formatINR(q.depositRequired)}`, 559, endY + 68, { align: 'right' });

  doc.setTextColor(109, 106, 104);
  doc.text(`Terms: ${q.terms}`, 36, endY + 98, { maxWidth: 520 });
  doc.save(`${q.refNo}.pdf`);
}

export async function generateInvoicePDF(inv: Invoice) {
  const doc = await createBrandedPDF('TAX INVOICE — DEMO', inv.refNo, `Due: ${formatDate(inv.dueDate)}`);
  doc.setTextColor(41, 40, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Bill To', 36, 114);
  doc.setFont('helvetica', 'normal');
  doc.text(inv.clientName, 36, 130);
  if (inv.projectTitle) doc.text(`Project: ${inv.projectTitle}`, 36, 144);
  doc.text(`Invoice Date: ${formatDate(inv.invoiceDate)}`, 36, 158);
  doc.text(`Status: ${inv.status}`, 36, 172);

  autoTable(doc, {
    startY: 192,
    head: [['Description', 'Qty', 'Rate', 'Discount', 'Amount']],
    body: inv.lines.map((l) => [
      l.description,
      String(l.quantity),
      formatINR(l.unitPrice),
      formatINR(l.discount),
      formatINR(Math.max(0, l.quantity * l.unitPrice - l.discount)),
    ]),
    headStyles: { fillColor: [36, 36, 37] },
    styles: { fontSize: 9 },
    margin: { left: 36, right: 36 },
  });

  const endY = (doc as any).lastAutoTable.finalY + 20;
  doc.setFontSize(10);
  doc.text(`Subtotal: ${formatINR(inv.subtotal)}`, 559, endY, { align: 'right' });
  doc.text(`Tax (${inv.taxRate}%): ${formatINR(inv.taxAmount)}`, 559, endY + 16, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Invoice Total: ${formatINR(inv.totalAmount)}`, 559, endY + 36, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Paid: ${formatINR(inv.paidAmount)}`, 559, endY + 54, { align: 'right' });
  doc.text(`Balance Due: ${formatINR(Math.max(0, inv.totalAmount - inv.paidAmount - inv.creditedAmount))}`, 559, endY + 70, { align: 'right' });
  doc.save(`${inv.refNo}.pdf`);
}

export async function generatePaymentReceiptPDF(p: PaymentRecord) {
  const doc = await createBrandedPDF('PAYMENT RECEIPT — DEMO', p.refNo, `Date: ${formatDate(p.paymentDate)}`);
  doc.setTextColor(41, 40, 42);
  doc.setFontSize(11);
  doc.text(`Received from: ${p.clientName}`, 36, 126);
  doc.text(`Milestone: ${p.milestone}`, 36, 146);
  doc.text(`Payment Method: ${p.method}`, 36, 166);
  doc.text(`Transaction Ref: ${p.transactionRef}`, 36, 186);
  if (p.invoiceRef) doc.text(`Allocated Invoice: ${p.invoiceRef}`, 36, 206);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(35, 128, 96);
  doc.text(`Amount Received: ${formatINR(p.amount)}`, 36, 246);
  doc.save(`${p.refNo}.pdf`);
}

export async function generateBookingConfirmationPDF(b: Booking) {
  const doc = await createBrandedPDF('BOOKING CONFIRMATION', b.refNo, `Shoot: ${formatDate(b.shootStartDate)}`);
  autoTable(doc, {
    startY: 118,
    head: [['Field', 'Details']],
    body: [
      ['Client', b.clientName],
      ['Package', b.packageName],
      ['Category', b.category],
      ['Shoot Dates', `${formatDate(b.shootStartDate)} to ${formatDate(b.shootEndDate)}`],
      ['Location', b.location],
      ['Assigned Photographer', b.assignedPhotographerName],
      ['Cinematographer', b.assignedCinematographerName || 'Not included'],
      ['Deliverables', b.deliverablesSummary],
      ['Agreed Amount', formatINR(b.agreedAmount)],
      ['Deposit Required', formatINR(b.depositAmount)],
      ['Recorded Paid', formatINR(b.paidAmount)],
      ['Status', b.status],
    ],
    headStyles: { fillColor: [139, 101, 61] },
    styles: { fontSize: 10 },
    margin: { left: 36, right: 36 },
  });
  doc.save(`${b.refNo}_Confirmation.pdf`);
}

export async function generateAlbumProofPDF(album: AlbumOrder) {
  const doc = await createBrandedPDF('ALBUM PROOF SUMMARY', album.refNo, `Proof v${album.proofVersion} · ${album.proofStatus}`);
  doc.setTextColor(41, 40, 42);
  doc.setFontSize(11);
  doc.text(`Client: ${album.clientName}`, 36, 120);
  doc.text(`Project: ${album.projectTitle}`, 36, 138);
  doc.text(`Specifications: ${album.size} · ${album.coverStyle} · ${album.paperType}`, 36, 156);
  doc.text(`Designer: ${album.assignedDesigner} · Print Partner: ${album.vendorName}`, 36, 174);

  autoTable(doc, {
    startY: 196,
    head: [['Spread #', 'Title', 'Template', 'Elements']],
    body: album.pages.map((p) => [String(p.pageNumber), p.title, p.template, String(p.elements.length)]),
    headStyles: { fillColor: [36, 36, 37] },
    styles: { fontSize: 9 },
    margin: { left: 36, right: 36 },
  });
  const endY = (doc as any).lastAutoTable.finalY + 24;
  doc.setFontSize(9);
  doc.setTextColor(130, 126, 121);
  doc.text(
    'Note: This proof summary is a demonstration document and is not a professionally validated print-ready prepress file.',
    36,
    endY,
    { maxWidth: 520 }
  );
  doc.save(`${album.refNo}_Proof_v${album.proofVersion}.pdf`);
}

export async function generateReportPDF(title: string, headers: string[], rows: (string | number)[][], filename: string) {
  const doc = await createBrandedPDF(title.toUpperCase(), `RPT-${Date.now().toString().slice(-6)}`, formatDate(new Date().toISOString()));
  autoTable(doc, {
    startY: 112,
    head: [headers],
    body: rows.map((r) => r.map(String)),
    headStyles: { fillColor: [139, 101, 61] },
    styles: { fontSize: 8 },
    margin: { left: 36, right: 36 },
  });
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

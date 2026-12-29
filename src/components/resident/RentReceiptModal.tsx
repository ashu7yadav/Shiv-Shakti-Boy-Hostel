import { CheckCircle2, Printer, X } from 'lucide-react';
import { RentPaymentRecord, SiteSettingsRecord } from '../../types/hostel';
import { SafeImage } from '../ui/SafeImage';

export function RentReceiptModal({
  payment,
  settings,
  onClose,
}: {
  payment: RentPaymentRecord | null;
  settings: SiteSettingsRecord;
  onClose: () => void;
}) {
  if (!payment) return null;

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Rent Receipt ${payment.receiptNumber}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white text-slate-900 rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Top Action Bar (hidden on print) */}
        <div className="no-print flex items-center justify-between px-6 py-4 bg-[#231815] text-white border-b border-white/10">
          <span className="text-sm font-semibold">Official Rent Receipt</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div className="printable-receipt p-7 sm:p-10 space-y-6 bg-white text-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-slate-200 pb-6">
            <div className="flex items-center gap-3.5">
              <SafeImage
                src={settings.logoUrl || '/assets/hostel/logo.png'}
                alt={settings.websiteTitle}
                className="h-14 w-auto object-contain rounded-lg bg-[#140E0C] p-1"
              />
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">
                  {settings.websiteTitle || 'Shiv Shakti Boys Hostel'}
                </h2>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D97706]">
                  {settings.tagline || 'STAY • STUDY • GROW'}
                </p>
                {settings.address && (
                  <p className="text-xs text-slate-500 mt-1 max-w-xs leading-snug">
                    {settings.address}
                  </p>
                )}
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Receipt Number
              </p>
              <p className="font-mono text-lg font-bold text-slate-900">
                {payment.receiptNumber}
              </p>
              <span
                className={`inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  payment.status === 'Verified'
                    ? 'bg-emerald-100 text-emerald-800'
                    : payment.status === 'Rejected'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                }`}
              >
                {payment.status === 'Verified' && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                {payment.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="bg-slate-50 rounded-2xl p-4 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Received From
              </p>
              <p className="font-bold text-slate-900">{payment.residentName}</p>
              <p className="text-xs text-slate-600">{payment.residentEmail}</p>
              <p className="text-xs text-slate-700 font-medium">
                Room: {payment.roomNumber || 'TBA'}
              </p>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Payment Details
              </p>
              <p className="text-xs text-slate-700">
                Payment Date: <strong className="text-slate-900">{payment.paymentDate}</strong>
              </p>
              <p className="text-xs text-slate-700">
                Method: <strong className="text-slate-900">{payment.paymentMethod}</strong>
              </p>
              {payment.referenceUtr && (
                <p className="text-xs text-slate-700 break-all">
                  Ref / UTR: <strong className="font-mono text-slate-900">{payment.referenceUtr}</strong>
                </p>
              )}
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Description</th>
                  <th className="px-4 py-3 text-left font-semibold">Billing Month</th>
                  <th className="px-4 py-3 text-right font-semibold">Amount (INR)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-slate-200">
                  <td className="px-4 py-4 font-medium text-slate-900">
                    Monthly Hostel Accommodation Rent
                  </td>
                  <td className="px-4 py-4 text-slate-700">{payment.billingMonth}</td>
                  <td className="px-4 py-4 text-right font-bold text-slate-900 tabular-nums">
                    ₹{Number(payment.amount || 0).toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-900 text-white">
                <tr>
                  <td colSpan={2} className="px-4 py-3 text-sm font-semibold">
                    Total Paid
                  </td>
                  <td className="px-4 py-3 text-right text-lg font-bold tabular-nums">
                    ₹{Number(payment.amount || 0).toLocaleString('en-IN')}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {payment.adminNotes && (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
              Note: {payment.adminNotes}
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-4 border-t border-slate-200 text-xs text-slate-500">
            <div>
              <p>This is a computer-generated receipt issued by {settings.websiteTitle}.</p>
              {settings.phone && <p className="mt-0.5">Contact: {settings.phone}{settings.email ? ` · ${settings.email}` : ''}</p>}
            </div>
            <div className="sm:text-right">
              <p className="font-semibold text-slate-800">Authorized Signatory</p>
              <p>{settings.websiteTitle}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

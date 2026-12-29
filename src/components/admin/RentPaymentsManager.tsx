import { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  QrCode,
  Receipt,
  Save,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { uploadMediaFile } from '../../lib/firebase';
import {
  createAdminRentPayment,
  deleteRentPayment,
  saveSiteSettings,
  updateRentPaymentStatus,
} from '../../lib/hostelService';
import {
  PaymentMethod,
  PaymentStatus,
  RentPaymentRecord,
  ResidentRecord,
  SiteSettingsRecord,
} from '../../types/hostel';
import { isSafeMediaUrl, validateUploadFile } from '../../utils/media';
import {
  PAYMENT_METHODS,
  formatBillingMonth,
  validatePaymentSubmission,
} from '../../utils/validation';
import { SafeImage } from '../ui/SafeImage';
import { RentReceiptModal } from '../resident/RentReceiptModal';

const STATUS_FILTERS: ('All' | PaymentStatus)[] = [
  'All',
  'Pending Verification',
  'Verified',
  'Rejected',
];

const STATUS_BADGE: Record<PaymentStatus, string> = {
  Verified: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  'Pending Verification': 'bg-[#D8B98B]/15 text-[#D8B98B] border-[#D8B98B]/40',
  Rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
};

export function RentPaymentsManager({
  payments,
  residents,
  settings,
  onRefresh,
  onNotify,
}: {
  payments: RentPaymentRecord[];
  residents: ResidentRecord[];
  settings: SiteSettingsRecord;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [filter, setFilter] = useState<'All' | PaymentStatus>('All');
  const [upiOpen, setUpiOpen] = useState(false);
  const [upiId, setUpiId] = useState(settings.upiId || '');
  const [upiPayeeName, setUpiPayeeName] = useState(settings.upiPayeeName || settings.websiteTitle);
  const [upiQrUrl, setUpiQrUrl] = useState(settings.upiQrUrl || '');
  const [savingUpi, setSavingUpi] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedResidentId, setSelectedResidentId] = useState('');
  const [rEmail, setREmail] = useState('');
  const [rName, setRName] = useState('');
  const [rRoom, setRRoom] = useState('');
  const [billingMonth, setBillingMonth] = useState(formatBillingMonth());
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [referenceUtr, setReferenceUtr] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<PaymentStatus>('Verified');
  const [adminNotes, setAdminNotes] = useState('');
  const [markPaid, setMarkPaid] = useState(true);
  const [saving, setSaving] = useState(false);

  const [receiptPayment, setReceiptPayment] = useState<RentPaymentRecord | null>(null);

  const totalCollected = payments
    .filter((p) => p.status === 'Verified')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const pendingCount = payments.filter((p) => p.status === 'Pending Verification').length;
  const currentMonth = formatBillingMonth();
  const thisMonthCollected = payments
    .filter((p) => p.status === 'Verified' && p.billingMonth.toLowerCase() === currentMonth.toLowerCase())
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const filtered = filter === 'All' ? payments : payments.filter((p) => p.status === filter);

  const handleSelectResident = (id: string) => {
    setSelectedResidentId(id);
    const res = residents.find((r) => r.id === id);
    if (res) {
      setREmail(res.email);
      setRName(res.name);
      setRRoom(res.roomNumber);
      setAmount(res.monthlyRent || 0);
    }
  };

  const handleUploadQr = async (file?: File) => {
    if (!file) return;
    const check = validateUploadFile(file, 'image');
    if (!check.valid) {
      onNotify('error', check.error || 'Invalid QR image file.');
      return;
    }
    setUploadingQr(true);
    try {
      const url = await uploadMediaFile(file, 'hostel-branding');
      setUpiQrUrl(url);
      onNotify('success', 'UPI QR code uploaded. Click Save UPI Settings to apply.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? `Upload failed: ${err.message}` : 'QR upload failed.'
      );
    } finally {
      setUploadingQr(false);
    }
  };

  const handleSaveUpi = async () => {
    if (upiQrUrl.trim() && !isSafeMediaUrl(upiQrUrl.trim())) {
      onNotify('error', 'Please enter a valid HTTPS or uploaded QR image URL.');
      return;
    }
    setSavingUpi(true);
    try {
      await saveSiteSettings({
        ...settings,
        upiId: upiId.trim(),
        upiPayeeName: upiPayeeName.trim(),
        upiQrUrl: upiQrUrl.trim(),
      });
      await onRefresh();
      onNotify('success', 'UPI payment details saved for Resident Portal.');
    } catch {
      onNotify('error', 'Could not save UPI settings.');
    } finally {
      setSavingUpi(false);
    }
  };

  const handleCreate = async () => {
    if (!rEmail.trim() || !rName.trim()) {
      onNotify('error', 'Please select a resident or enter name & Gmail.');
      return;
    }
    const errs = validatePaymentSubmission({
      billingMonth,
      amount,
      paymentMethod: method,
      referenceUtr,
      paymentDate,
    });
    const firstErr = Object.values(errs)[0];
    if (firstErr) {
      onNotify('error', firstErr);
      return;
    }

    setSaving(true);
    try {
      const matched = residents.find(
        (r) => r.id === selectedResidentId || r.email.toLowerCase() === rEmail.trim().toLowerCase()
      );
      await createAdminRentPayment(
        {
          residentEmail: rEmail,
          residentName: rName,
          roomNumber: rRoom || 'TBA',
          billingMonth,
          amount,
          paymentMethod: method,
          referenceUtr,
          paymentDate,
          status,
          adminNotes,
        },
        markPaid && matched ? matched.id : undefined
      );
      await onRefresh();
      setCreateOpen(false);
      setReferenceUtr('');
      setAdminNotes('');
      onNotify('success', 'Payment recorded and receipt generated.');
    } catch {
      onNotify('error', 'Could not record payment.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (p: RentPaymentRecord, nextStatus: PaymentStatus) => {
    const matched = residents.find(
      (r) => r.email.toLowerCase() === p.residentEmail.toLowerCase()
    );
    try {
      await updateRentPaymentStatus(
        p.id,
        nextStatus,
        nextStatus === 'Verified'
          ? 'Payment verified by hostel management.'
          : 'Please check transaction reference and resubmit.',
        nextStatus === 'Verified' && matched
          ? { id: matched.id, paymentDate: p.paymentDate }
          : undefined
      );
      await onRefresh();
      onNotify(
        'success',
        nextStatus === 'Verified'
          ? `${p.receiptNumber} verified${matched ? ' and resident marked Paid.' : '.'}`
          : `${p.receiptNumber} marked ${nextStatus}.`
      );
    } catch {
      onNotify('error', 'Could not update payment status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Rent Payments &amp; Receipts</h2>
          <p className="text-sm text-[#C9BEB3]">
            Log payments, verify resident UPI submissions, issue printable receipts, and manage your UPI QR code.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setUpiOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#D8B98B]/40 text-[#D8B98B] hover:bg-[#D8B98B]/10 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            UPI &amp; QR Setup
          </button>
          <button
            type="button"
            onClick={() => {
              if (residents[0] && !selectedResidentId) {
                handleSelectResident(residents[0].id);
              }
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-xs sm:text-sm font-semibold glow-orange-btn cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Record Payment
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-5">
          <p className="text-xs text-[#C9BEB3]">Total Verified Collected</p>
          <p className="text-3xl font-bold text-white tabular-nums mt-1">
            ₹{totalCollected.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-emerald-300 mt-1">
            {payments.filter((p) => p.status === 'Verified').length} verified receipts
          </p>
        </div>
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-5">
          <p className="text-xs text-[#C9BEB3]">Collected ({currentMonth})</p>
          <p className="text-3xl font-bold text-white tabular-nums mt-1">
            ₹{thisMonthCollected.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#D8B98B] mt-1">Current billing cycle</p>
        </div>
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-5">
          <p className="text-xs text-[#C9BEB3]">Pending Verification</p>
          <p className="text-3xl font-bold text-white tabular-nums mt-1">{pendingCount}</p>
          <p className="text-xs text-[#DE7E52] mt-1">Resident proofs awaiting check</p>
        </div>
      </div>

      {/* Collapsible UPI Setup */}
      {upiOpen && (
        <div className="bg-[#231815] border border-[#D8B98B]/35 rounded-2xl p-6 space-y-4">
          <h3 className="font-serif text-lg font-bold text-white">Hostel UPI &amp; QR Code</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">UPI ID</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g., shivshaktihostel@okaxis"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Payee Name</label>
              <input
                type="text"
                value={upiPayeeName}
                onChange={(e) => setUpiPayeeName(e.target.value)}
                placeholder="Shiv Shakti Boys Hostel"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-[#EFE6DB]">QR Code Image URL</label>
                <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DE7E52] cursor-pointer">
                  <Upload className="w-3 h-3" aria-hidden="true" />
                  {uploadingQr ? 'Uploading...' : 'Upload QR'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadQr(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={upiQrUrl}
                onChange={(e) => setUpiQrUrl(e.target.value)}
                placeholder="/api/media/... or HTTPS link"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {upiQrUrl && isSafeMediaUrl(upiQrUrl) ? (
              <div className="flex items-center gap-3">
                <SafeImage
                  src={upiQrUrl}
                  alt="UPI QR preview"
                  className="w-16 h-16 object-contain rounded-xl bg-white p-1 border border-white/20"
                />
                <span className="text-xs text-[#C9BEB3]">Displayed inside Resident Portal</span>
              </div>
            ) : (
              <span className="text-xs text-[#C9BEB3]">No QR uploaded yet — residents can still copy your UPI ID.</span>
            )}
            <button
              type="button"
              disabled={savingUpi}
              onClick={handleSaveUpi}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              {savingUpi ? 'Saving...' : 'Save UPI Settings'}
            </button>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
              filter === f
                ? 'bg-[#B8512A] text-white'
                : 'bg-[#231815] text-[#C9BEB3] border border-white/10 hover:text-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Ledger */}
      {filtered.length === 0 ? (
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-8 text-center text-sm text-[#C9BEB3]">
          No rent payment records match this filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="bg-[#231815] border border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#D8B98B]">
                    {p.receiptNumber}
                  </span>
                  <h3 className="text-base font-semibold text-white">{p.residentName}</h3>
                  <span className="text-xs text-[#C9BEB3]">Room {p.roomNumber}</span>
                  <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[p.status]}`}>
                    {p.status}
                  </span>
                </div>
                <p className="text-xs text-[#C9BEB3]">
                  {p.residentEmail} &middot; {p.billingMonth} &middot; {p.paymentMethod}
                  {p.referenceUtr ? ` · Ref: ${p.referenceUtr}` : ''} &middot; Paid on {p.paymentDate}
                </p>
                {p.adminNotes && (
                  <p className="text-xs text-[#EFE6DB]/80">Note: {p.adminNotes}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="text-lg font-bold text-white tabular-nums mr-2">
                  ₹{Number(p.amount || 0).toLocaleString('en-IN')}
                </span>
                {p.status === 'Pending Verification' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleVerify(p, 'Verified')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-xs font-semibold text-emerald-300 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Verify &amp; Mark Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerify(p, 'Rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-xs font-semibold text-rose-300 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Reject
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setReceiptPayment(p)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                  Receipt
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteRentPayment(p.id);
                    await onRefresh();
                    onNotify('success', 'Payment record removed.');
                  }}
                  aria-label={`Delete payment ${p.receiptNumber}`}
                  className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Record Payment Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-[#231815] border border-white/15 rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-white">Record Rent Payment</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {residents.length > 0 && (
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Select Resident</label>
                <select
                  value={selectedResidentId}
                  onChange={(e) => handleSelectResident(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white"
                >
                  <option value="">-- Choose resident --</option>
                  {residents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} (Room {r.roomNumber}) — {r.email}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Resident Name *</label>
                <input value={rName} onChange={(e) => setRName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Resident Email *</label>
                <input type="email" value={rEmail} onChange={(e) => setREmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Room Number</label>
                <input value={rRoom} onChange={(e) => setRRoom(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Billing Month *</label>
                <input value={billingMonth} onChange={(e) => setBillingMonth(e.target.value)} placeholder="December 2026" className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Amount (₹) *</label>
                <input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white tabular-nums" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Payment Method</label>
                <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white">
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Payment Date *</label>
                <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white [color-scheme:dark]" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as PaymentStatus)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white">
                  <option value="Verified">Verified</option>
                  <option value="Pending Verification">Pending Verification</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">
                UPI / UTR / Reference {method === 'UPI' ? '*' : '(optional)'}
              </label>
              <input value={referenceUtr} onChange={(e) => setReferenceUtr(e.target.value)} placeholder="e.g., 436512345678" className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
            </div>

            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Notes (optional)</label>
              <input value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} placeholder="Paid via PhonePe / Cash to warden" className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
              <input type="checkbox" checked={markPaid} onChange={(e) => setMarkPaid(e.target.checked)} className="accent-[#B8512A] w-4 h-4" />
              Also mark resident&apos;s rent status as Paid
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-full border border-white/15 text-xs text-white cursor-pointer">Cancel</button>
              <button type="button" disabled={saving} onClick={handleCreate} className="px-5 py-2 rounded-full bg-[#B8512A] text-xs font-semibold text-white cursor-pointer">
                {saving ? 'Saving...' : 'Save & Generate Receipt'}
              </button>
            </div>
          </div>
        </div>
      )}

      <RentReceiptModal
        payment={receiptPayment}
        settings={settings}
        onClose={() => setReceiptPayment(null)}
      />
    </div>
  );
}

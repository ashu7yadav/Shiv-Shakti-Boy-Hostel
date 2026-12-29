import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  DoorClosed,
  LogOut,
  Pin,
  Plus,
  QrCode,
  Receipt,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { DEFAULT_SETTINGS } from '../../data/defaults';
import {
  auth,
  consumeGoogleRedirectResult,
  signInWithGoogle,
  signInWithGoogleRedirect,
} from '../../lib/firebase';
import { formatAuthErrorMessage, resolveRedirectOutcomeMessage } from '../../utils/authErrors';
import {
  fetchResidentPortalData,
  submitMaintenanceRequest,
  submitResidentPaymentProof,
} from '../../lib/hostelService';
import {
  MaintenanceCategory,
  MaintenanceRequestRecord,
  NoticeRecord,
  PaymentMethod,
  PaymentStatus,
  RentPaymentRecord,
  ResidentRecord,
  SiteSettingsRecord,
} from '../../types/hostel';
import { isSafeMediaUrl } from '../../utils/media';
import {
  PAYMENT_METHODS,
  buildUpiDeepLink,
  formatBillingMonth,
  formatTimestamp,
  validateMaintenanceInput,
  validatePaymentSubmission,
} from '../../utils/validation';
import { SafeImage } from '../ui/SafeImage';
import { RentReceiptModal } from './RentReceiptModal';

const MAINTENANCE_CATEGORIES: MaintenanceCategory[] = [
  'Electrical',
  'Plumbing',
  'Wi-Fi',
  'Cleaning',
  'Furniture',
  'Mess',
  'Other',
];

const RENT_STATUS_STYLES: Record<string, string> = {
  Paid: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  Due: 'bg-[#D8B98B]/15 text-[#D8B98B] border-[#D8B98B]/40',
  Overdue: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
};

const TICKET_STATUS_STYLES: Record<string, string> = {
  Open: 'bg-[#B8512A]/15 text-[#DE7E52] border-[#B8512A]/35',
  'In Progress': 'bg-[#D8B98B]/15 text-[#D8B98B] border-[#D8B98B]/40',
  Resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
};

export function ResidentPortal({
  onBackToSite,
  onNotify,
}: {
  onBackToSite: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [loading, setLoading] = useState(false);
  const [resident, setResident] = useState<ResidentRecord | null>(null);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [tickets, setTickets] = useState<MaintenanceRequestRecord[]>([]);
  const [payments, setPayments] = useState<RentPaymentRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettingsRecord>(DEFAULT_SETTINGS);
  const [receiptPayment, setReceiptPayment] = useState<RentPaymentRecord | null>(null);

  // Payment proof form
  const [payMonth, setPayMonth] = useState(formatBillingMonth());
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');
  const [payUtr, setPayUtr] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [payErrors, setPayErrors] = useState<Record<string, string>>({});
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const [category, setCategory] = useState<MaintenanceCategory>('Electrical');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadPortalData = useCallback(
    async (uid: string, email: string) => {
      setLoading(true);
      try {
        const data = await fetchResidentPortalData(uid, email);
        setResident(data.resident);
        setNotices(data.notices);
        setTickets(data.tickets);
        setPayments(data.payments);
        setSettings(data.settings);
        if (data.resident?.monthlyRent) {
          setPayAmount((prev) => (prev > 0 ? prev : data.resident!.monthlyRent));
        }
      } catch {
        onNotify('error', 'Could not load resident portal details right now.');
      } finally {
        setLoading(false);
      }
    },
    [onNotify]
  );

  useEffect(() => {
    let active = true;
    let redirectSettled = false;

    const handleUserSession = async (nextUser: User | null) => {
      if (!active) return;
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified && nextUser.email) {
        await loadPortalData(nextUser.uid, nextUser.email);
      } else {
        setResident(null);
        setNotices([]);
        setTickets([]);
      }
      if (active && (nextUser || redirectSettled)) {
        setAuthReady(true);
      }
    };

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      void handleUserSession(nextUser);
    });

    consumeGoogleRedirectResult().then(async (result) => {
      if (!active) return;
      redirectSettled = true;
      const effectiveUser = result.user ?? auth.currentUser;
      const message = resolveRedirectOutcomeMessage({
        hasUser: Boolean(effectiveUser),
        hadPendingRedirect: result.hadPendingRedirect,
        error: result.error,
        hostname: window.location.hostname,
      });
      if (message) {
        setAuthError(message);
      }
      if (result.user) {
        await handleUserSession(result.user);
      } else if (active) {
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [loadPortalData]);

  const handleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      const result = await signInWithGoogle();
      if (result === 'signed-in') {
        setSigningIn(false);
      }
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err, window.location.hostname));
      setSigningIn(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err, window.location.hostname));
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    onNotify('success', 'Signed out of Resident Portal.');
  };

  const handleSubmitTicket = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.email || !resident) return;

    const validationErrors = validateMaintenanceInput({
      title,
      description,
      category,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await submitMaintenanceRequest({
        residentUid: user.uid,
        residentEmail: user.email,
        residentName: resident.name || user.displayName || 'Resident',
        roomNumber: resident.roomNumber || 'Unassigned',
        category,
        priority,
        title,
        description,
      });
      setTitle('');
      setDescription('');
      setCategory('Electrical');
      setPriority('Normal');
      setErrors({});
      await loadPortalData(user.uid, user.email);
      onNotify('success', 'Maintenance request submitted to hostel management.');
    } catch {
      onNotify('error', 'Could not submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitPaymentProof = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.email || !resident) return;

    const validationErrors = validatePaymentSubmission({
      billingMonth: payMonth,
      amount: payAmount,
      paymentMethod: payMethod,
      referenceUtr: payUtr,
      paymentDate: payDate,
    });
    setPayErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmittingPayment(true);
    try {
      const res = await submitResidentPaymentProof({
        residentEmail: user.email,
        residentName: resident.name || user.displayName || 'Resident',
        roomNumber: resident.roomNumber || 'Unassigned',
        billingMonth: payMonth,
        amount: payAmount,
        paymentMethod: payMethod,
        referenceUtr: payUtr,
        paymentDate: payDate,
      });
      setPayUtr('');
      setPayErrors({});
      await loadPortalData(user.uid, user.email);
      onNotify(
        'success',
        `Payment proof ${res.receiptNumber} submitted for verification.`
      );
    } catch {
      onNotify('error', 'Could not submit payment proof. Please try again.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleCopyUpi = async () => {
    if (!settings.upiId) return;
    try {
      await navigator.clipboard.writeText(settings.upiId);
      onNotify('success', 'UPI ID copied to clipboard.');
    } catch {
      onNotify('error', 'Could not copy automatically. Please copy manually.');
    }
  };

  const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
    Verified: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    'Pending Verification': 'bg-[#D8B98B]/15 text-[#D8B98B] border-[#D8B98B]/40',
    Rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#140E0C] flex items-center justify-center text-[#C9BEB3] text-sm">
        Checking resident session...
      </div>
    );
  }

  // --- Sign-In Gate ---
  if (!user) {
    return (
      <div className="min-h-screen bg-[#140E0C] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-[#231815] border border-white/10 rounded-3xl p-8 text-center shadow-2xl">
          <div className="inline-flex p-1.5 rounded-2xl bg-[#140E0C] border border-[#D8B98B]/25 shadow-xl mb-5">
            <SafeImage
              src="/assets/hostel/logo.png"
              alt="Shiv Shakti Boys Hostel"
              className="h-24 w-auto object-contain rounded-xl"
            />
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D8B98B] mb-2">
            Resident Portal
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white mb-2">
            Welcome Home
          </h1>
          <p className="text-sm text-[#C9BEB3] mb-7 leading-relaxed">
            Sign in with your registered Google email to check rent status, pay via UPI &amp; download receipts, read hostel notices, and raise maintenance requests.
          </p>

          {authError && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 mb-4">
              {authError}
            </p>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="w-full py-3.5 px-6 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold glow-orange-btn transition-all cursor-pointer mb-3"
          >
            {signingIn ? 'Opening Sign In...' : 'Sign in with Google'}
          </button>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleRedirectSignIn}
            className="block w-full py-2 text-xs text-[#D8B98B] hover:text-white disabled:opacity-60 transition-colors cursor-pointer mb-3"
          >
            Popup blocked? Sign in with redirect instead
          </button>

          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 text-xs text-[#C9BEB3] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Public Website
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#140E0C] text-white">
      <header className="sticky top-0 z-30 bg-[#140E0C]/92 backdrop-blur-md border-b border-white/8 px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <SafeImage
            src="/assets/hostel/logo.png"
            alt="Shiv Shakti Boys Hostel"
            className="h-9 w-auto object-contain rounded"
          />
          <div className="min-w-0">
            <p className="font-serif text-sm font-bold text-white truncate">Resident Portal</p>
            <p className="text-[11px] text-[#D8B98B] truncate">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Website
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-semibold text-rose-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
        {loading && (
          <p className="text-xs text-[#D8B98B]">Loading your resident account...</p>
        )}

        {!user.emailVerified && (
          <div className="bg-[#231815] border border-rose-500/35 rounded-2xl p-6 flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-white">Email Verification Required</h2>
              <p className="text-sm text-[#C9BEB3] mt-1">
                Please sign in with a verified Google account to access your resident details and notices.
              </p>
            </div>
          </div>
        )}

        {user.emailVerified && !loading && !resident && (
          <div className="bg-[#231815] border border-[#D8B98B]/35 rounded-3xl p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <span className="w-12 h-12 rounded-2xl bg-[#D8B98B]/15 border border-[#D8B98B]/35 text-[#D8B98B] flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-serif text-2xl font-bold text-white mb-1">
                  Account Not Linked Yet
                </h1>
                <p className="text-sm text-[#C9BEB3] max-w-2xl leading-relaxed">
                  You are signed in as <span className="text-white font-medium">{user.email}</span>. Ask the hostel owner to add this Gmail address in{' '}
                  <span className="text-[#D8B98B]">Admin &rarr; Residents &amp; Portal</span> to unlock your room details, rent tracker, and maintenance requests.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              className="px-6 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold whitespace-nowrap cursor-pointer shrink-0"
            >
              Back to Website
            </button>
          </div>
        )}

        {/* Resident Overview KPIs */}
        {resident && (
          <>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D8B98B] mb-1">
                Active Resident Profile
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white">
                Hello, {resident.name}
              </h1>
              <p className="text-sm text-[#C9BEB3] mt-1">
                {resident.roomType || 'Hostel Resident'} &middot; {resident.phone || resident.email}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#231815] border border-white/10 rounded-2xl p-5">
                <span className="flex items-center gap-2 text-xs text-[#C9BEB3] mb-2">
                  <DoorClosed className="w-4 h-4 text-[#D8B98B]" aria-hidden="true" />
                  Room Number
                </span>
                <p className="text-2xl font-bold text-white">{resident.roomNumber || 'TBA'}</p>
                <p className="text-xs text-[#C9BEB3] mt-1">{resident.roomType || 'Standard'}</p>
              </div>

              <div className="bg-[#231815] border border-white/10 rounded-2xl p-5">
                <span className="flex items-center gap-2 text-xs text-[#C9BEB3] mb-2">
                  <CreditCard className="w-4 h-4 text-[#D8B98B]" aria-hidden="true" />
                  Monthly Rent
                </span>
                <p className="text-2xl font-bold text-white tabular-nums">
                  {resident.monthlyRent > 0
                    ? `₹${resident.monthlyRent.toLocaleString('en-IN')}`
                    : 'Contact Admin'}
                </p>
                <p className="text-xs text-[#C9BEB3] mt-1">Per month</p>
              </div>

              <div className="bg-[#231815] border border-white/10 rounded-2xl p-5">
                <span className="flex items-center gap-2 text-xs text-[#C9BEB3] mb-2">
                  <CheckCircle2 className="w-4 h-4 text-[#D8B98B]" aria-hidden="true" />
                  Rent Status
                </span>
                <span
                  className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-semibold border ${
                    RENT_STATUS_STYLES[resident.rentStatus] || RENT_STATUS_STYLES.Due
                  }`}
                >
                  {resident.rentStatus}
                </span>
                {resident.lastPaidDate && (
                  <p className="text-xs text-[#C9BEB3] mt-2">
                    Last paid: <span className="text-white">{resident.lastPaidDate}</span>
                  </p>
                )}
              </div>

              <div className="bg-[#231815] border border-white/10 rounded-2xl p-5">
                <span className="flex items-center gap-2 text-xs text-[#C9BEB3] mb-2">
                  <Calendar className="w-4 h-4 text-[#D8B98B]" aria-hidden="true" />
                  Next Due Date
                </span>
                <p className="text-xl font-bold text-white">{resident.dueDate || '5th of Month'}</p>
                <p className="text-xs text-[#D8B98B] mt-1">
                  {resident.isActive ? 'Active Stay' : 'Inactive'}
                </p>
              </div>
            </div>
          </>
        )}

        {/* Rent Payments, UPI QR & Receipts */}
        {resident && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
            <div className="lg:col-span-2 bg-[#231815] border border-white/10 rounded-3xl p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#D8B98B]/15 border border-[#D8B98B]/30 text-[#D8B98B] flex items-center justify-center">
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-serif text-xl font-bold text-white">Pay Rent &amp; Submit Proof</h2>
                  <p className="text-xs text-[#C9BEB3]">Send via UPI and log your UTR for verification</p>
                </div>
              </div>

              {(settings.upiId || (settings.upiQrUrl && isSafeMediaUrl(settings.upiQrUrl))) && (
                <div className="rounded-2xl bg-[#140E0C]/80 border border-[#D8B98B]/30 p-4 flex flex-col sm:flex-row items-center gap-4">
                  {settings.upiQrUrl && isSafeMediaUrl(settings.upiQrUrl) && (
                    <SafeImage
                      src={settings.upiQrUrl}
                      alt="Hostel UPI QR Code"
                      className="w-24 h-24 object-contain rounded-xl bg-white p-1.5 shrink-0"
                    />
                  )}
                  <div className="space-y-2 text-center sm:text-left min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D8B98B]">
                      {settings.upiPayeeName || settings.websiteTitle}
                    </p>
                    {settings.upiId && (
                      <div className="flex items-center justify-center sm:justify-start gap-2">
                        <span className="font-mono text-xs text-white truncate">{settings.upiId}</span>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          aria-label="Copy UPI ID"
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#D8B98B] cursor-pointer shrink-0"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {(() => {
                      const upiHref = buildUpiDeepLink(
                        settings.upiId,
                        settings.upiPayeeName || settings.websiteTitle,
                        payAmount || resident.monthlyRent,
                        `${payMonth} Rent Room ${resident.roomNumber}`
                      );
                      return upiHref ? (
                        <a
                          href={upiHref}
                          className="inline-block px-3.5 py-1.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-[11px] font-semibold"
                        >
                          Open UPI App
                        </a>
                      ) : null;
                    })()}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmitPaymentProof} noValidate className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#EFE6DB] mb-1">Billing Month *</label>
                    <input
                      value={payMonth}
                      onChange={(e) => setPayMonth(e.target.value)}
                      placeholder="December 2026"
                      className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white focus:outline-none focus:border-[#B8512A]"
                    />
                    {payErrors.billingMonth && <p className="text-[11px] text-rose-400 mt-1">{payErrors.billingMonth}</p>}
                  </div>
                  <div>
                    <label className="block text-xs text-[#EFE6DB] mb-1">Amount (₹) *</label>
                    <input
                      type="number"
                      min={1}
                      value={payAmount}
                      onChange={(e) => setPayAmount(Number(e.target.value) || 0)}
                      className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white tabular-nums focus:outline-none focus:border-[#B8512A]"
                    />
                    {payErrors.amount && <p className="text-[11px] text-rose-400 mt-1">{payErrors.amount}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#EFE6DB] mb-1">Method</label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white focus:outline-none focus:border-[#B8512A]"
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#EFE6DB] mb-1">Payment Date *</label>
                    <input
                      type="date"
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white [color-scheme:dark] focus:outline-none focus:border-[#B8512A]"
                    />
                    {payErrors.paymentDate && <p className="text-[11px] text-rose-400 mt-1">{payErrors.paymentDate}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#EFE6DB] mb-1">
                    UTR / Transaction Reference {payMethod === 'UPI' ? '*' : '(optional)'}
                  </label>
                  <input
                    value={payUtr}
                    onChange={(e) => setPayUtr(e.target.value)}
                    placeholder="e.g., 436512345678"
                    className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white focus:outline-none focus:border-[#B8512A]"
                  />
                  {payErrors.referenceUtr && <p className="text-[11px] text-rose-400 mt-1">{payErrors.referenceUtr}</p>}
                </div>

                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="w-full py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold glow-orange-btn cursor-pointer"
                >
                  {submittingPayment ? 'Submitting...' : 'Submit Payment Proof'}
                </button>
              </form>
            </div>

            <section className="lg:col-span-3 bg-[#231815] border border-white/10 rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#B8512A]/15 border border-[#B8512A]/30 text-[#DE7E52] flex items-center justify-center">
                  <Receipt className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-serif text-xl font-bold text-white">
                    Payment History &amp; Receipts ({payments.length})
                  </h2>
                  <p className="text-xs text-[#C9BEB3]">Download printable receipts for verified payments</p>
                </div>
              </div>

              {payments.length === 0 ? (
                <p className="text-sm text-[#C9BEB3] py-6">
                  No rent payments recorded yet. Submit a payment proof once paid or wait for the warden to log cash payments.
                </p>
              ) : (
                <div className="space-y-3">
                  {payments.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-[#140E0C]/70 border border-white/8 p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-white">{p.billingMonth}</span>
                          <span className="font-mono text-[11px] text-[#D8B98B]">{p.receiptNumber}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${PAYMENT_STATUS_STYLES[p.status]}`}>
                            {p.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#C9BEB3]">
                          {p.paymentMethod} &middot; Paid {p.paymentDate}
                          {p.referenceUtr ? ` · Ref: ${p.referenceUtr}` : ''}
                        </p>
                        {p.adminNotes && (
                          <p className="text-[11px] text-emerald-200">{p.adminNotes}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-base font-bold text-white tabular-nums">
                          ₹{Number(p.amount || 0).toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setReceiptPayment(p)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-[#B8512A] text-xs font-semibold text-white transition-colors cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                          Receipt
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Notice Board */}
        <section className="bg-[#231815] border border-white/10 rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="w-9 h-9 rounded-xl bg-[#D8B98B]/15 border border-[#D8B98B]/30 text-[#D8B98B] flex items-center justify-center">
              <Bell className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-2xl font-bold text-white">Hostel Notice Board</h2>
              <p className="text-xs text-[#C9BEB3]">Latest announcements from the hostel warden</p>
            </div>
          </div>

          {notices.length === 0 ? (
            <p className="text-sm text-[#C9BEB3]">No active notices posted right now.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {notices.map((notice) => (
                <article
                  key={notice.id}
                  className={`rounded-2xl p-5 border ${
                    notice.isPinned
                      ? 'bg-[#D8B98B]/8 border-[#D8B98B]/35'
                      : 'bg-[#140E0C]/70 border-white/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D8B98B]">
                      {notice.category}
                    </span>
                    {notice.isPinned && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#D8B98B]">
                        <Pin className="w-3 h-3" aria-hidden="true" />
                        Pinned
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-white mb-1.5">{notice.title}</h3>
                  <p className="text-sm text-[#C9BEB3] leading-relaxed">{notice.message}</p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Maintenance Requests */}
        {resident && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
            <form
              onSubmit={handleSubmitTicket}
              noValidate
              className="lg:col-span-2 bg-[#231815] border border-white/10 rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#B8512A]/15 border border-[#B8512A]/30 text-[#DE7E52] flex items-center justify-center">
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-serif text-xl font-bold text-white">Raise Maintenance Request</h2>
                  <p className="text-xs text-[#C9BEB3]">Room {resident.roomNumber}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#EFE6DB] mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MaintenanceCategory)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white focus:outline-none focus:border-[#B8512A]"
                  >
                    {MAINTENANCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#EFE6DB] mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as 'Normal' | 'Urgent')}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-xs text-white focus:outline-none focus:border-[#B8512A]"
                  >
                    <option value="Normal">Normal</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Issue Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Ceiling fan making noise"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                />
                {errors.title && <p className="text-xs text-rose-400 mt-1">{errors.title}</p>}
              </div>

              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Description *</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share details so our technician can fix it quickly."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white resize-none focus:outline-none focus:border-[#B8512A]"
                />
                {errors.description && (
                  <p className="text-xs text-rose-400 mt-1">{errors.description}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold glow-orange-btn cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </form>

            <section className="lg:col-span-3 bg-[#231815] border border-white/10 rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#B8512A]/15 border border-[#B8512A]/30 text-[#DE7E52] flex items-center justify-center">
                  <Wrench className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-serif text-xl font-bold text-white">
                    My Requests ({tickets.length})
                  </h2>
                  <p className="text-xs text-[#C9BEB3]">Track live status and warden notes</p>
                </div>
              </div>

              {tickets.length === 0 ? (
                <p className="text-sm text-[#C9BEB3] py-6">
                  You have not raised any maintenance requests yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {tickets.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl bg-[#140E0C]/70 border border-white/8 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white">{t.title}</span>
                          {t.priority === 'Urgent' && (
                            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/35">
                              Urgent
                            </span>
                          )}
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            TICKET_STATUS_STYLES[t.status] || TICKET_STATUS_STYLES.Open
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#C9BEB3] leading-relaxed">{t.description}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#C9BEB3]/80">
                        <span className="text-[#D8B98B]">{t.category}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {formatTimestamp(t.createdAt)}
                        </span>
                      </div>
                      {t.adminNotes && (
                        <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2">
                          Warden note: {t.adminNotes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <RentReceiptModal
        payment={receiptPayment}
        settings={settings}
        onClose={() => setReceiptPayment(null)}
      />
    </div>
  );
}

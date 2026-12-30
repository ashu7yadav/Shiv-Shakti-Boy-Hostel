import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  ArrowLeft,
  BedDouble,
  BookOpen,
  Calendar,
  CalendarCheck,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  HelpCircle,
  Image as ImageIcon,
  Info,
  LayoutDashboard,
  Lock,
  LogOut,
  MailCheck,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  Receipt,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
  User as UserIcon,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  consumeGoogleRedirectResult,
  refreshCurrentUser,
  sendAdminPasswordReset,
  sendVerificationToCurrentUser,
  signInWithAdminPassword,
  signInWithGoogle,
  signInWithGoogleRedirect,
} from '../../lib/firebase';
import { formatAuthErrorMessage, resolveRedirectOutcomeMessage } from '../../utils/authErrors';
import {
  checkIsAuthorizedAdmin,
  fetchAllAdminData,
  seedStarterContent,
} from '../../lib/hostelService';
import {
  BookingRequestRecord,
  EnquiryRecord,
  FacilityRecord,
  FaqRecord,
  GalleryItemRecord,
  LandmarkRecord,
  MaintenanceRequestRecord,
  MessMenuDayRecord,
  NoticeRecord,
  RentPaymentRecord,
  ResidentRecord,
  RoomRecord,
  SiteSettingsRecord,
  TestimonialRecord,
  VisitRequestRecord,
} from '../../types/hostel';
import { DEFAULT_MESS_MENU, DEFAULT_SETTINGS } from '../../data/defaults';
import { formatTimestamp } from '../../utils/validation';
import { SafeImage } from '../ui/SafeImage';
import { MediaManager } from './MediaManager';
import { RoomsManager } from './RoomsManager';
import { FacilitiesManager } from './FacilitiesManager';
import { BookingsManager, EnquiriesManager } from './LeadsManager';
import { SettingsManager } from './SettingsManager';
import {
  FaqsManager,
  LandmarksManager,
  MessMenuManager,
  ResidentPortalManager,
  TestimonialsManager,
  VisitsManager,
} from './PremiumContentManagers';
import { RentPaymentsManager } from './RentPaymentsManager';

type AdminTab =
  | 'overview'
  | 'rooms'
  | 'facilities'
  | 'photos'
  | 'videos'
  | 'mess-menu'
  | 'visits'
  | 'landmarks'
  | 'reviews'
  | 'faqs'
  | 'residents'
  | 'payments'
  | 'about'
  | 'contact'
  | 'enquiries'
  | 'bookings'
  | 'settings'
  | 'guide'
  | 'profile';

const SIDEBAR_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'photos', label: 'Manage Photos', icon: ImageIcon },
  { id: 'videos', label: 'Manage Videos', icon: Film },
  { id: 'rooms', label: 'Manage Rooms', icon: BedDouble },
  { id: 'facilities', label: 'Manage Facilities', icon: Sparkles },
  { id: 'mess-menu', label: 'Mess Menu', icon: Utensils },
  { id: 'visits', label: 'Scheduled Visits', icon: Calendar },
  { id: 'landmarks', label: 'Nearby Landmarks', icon: MapPin },
  { id: 'reviews', label: 'Reviews & Ratings', icon: Star },
  { id: 'faqs', label: 'Rules & FAQs', icon: HelpCircle },
  { id: 'residents', label: 'Residents & Portal', icon: Users },
  { id: 'payments', label: 'Rent & Receipts', icon: Receipt },
  { id: 'enquiries', label: 'Enquiries', icon: MessageSquare },
  { id: 'bookings', label: 'Booking Requests', icon: CalendarCheck },
  { id: 'about', label: 'About Us', icon: Info },
  { id: 'contact', label: 'Contact Details', icon: Phone },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'guide', label: 'Owner Guide', icon: BookOpen },
  { id: 'profile', label: 'Admin Profile', icon: UserIcon },
];

export function AdminDashboard({
  onBackToSite,
  onSiteDataChanged,
  onNotify,
}: {
  onBackToSite: () => void;
  onSiteDataChanged: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [adminEmail, setAdminEmail] = useState(BOOTSTRAPPED_ADMIN_EMAIL);
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sendingVerification, setSendingVerification] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [settings, setSettings] = useState<SiteSettingsRecord>(DEFAULT_SETTINGS);
  const [rooms, setRooms] = useState<RoomRecord[]>([]);
  const [facilities, setFacilities] = useState<FacilityRecord[]>([]);
  const [gallery, setGallery] = useState<GalleryItemRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRequestRecord[]>([]);
  const [messMenu, setMessMenu] = useState<MessMenuDayRecord[]>(DEFAULT_MESS_MENU);
  const [visits, setVisits] = useState<VisitRequestRecord[]>([]);
  const [landmarks, setLandmarks] = useState<LandmarkRecord[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [faqs, setFaqs] = useState<FaqRecord[]>([]);
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [residents, setResidents] = useState<ResidentRecord[]>([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState<MaintenanceRequestRecord[]>([]);
  const [rentPayments, setRentPayments] = useState<RentPaymentRecord[]>([]);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await fetchAllAdminData();
      setSettings(data.settings);
      setRooms(data.rooms);
      setFacilities(data.facilities);
      setGallery(data.gallery);
      setEnquiries(data.enquiries);
      setBookings(data.bookings);
      setMessMenu(data.messMenu);
      setVisits(data.visits);
      setLandmarks(data.landmarks);
      setTestimonials(data.testimonials);
      setFaqs(data.faqs);
      setNotices(data.notices);
      setResidents(data.residents);
      setMaintenanceRequests(data.maintenanceRequests);
      setRentPayments(data.rentPayments);
      onSiteDataChanged();
    } catch {
      onNotify('error', 'Could not load dashboard data. Please ensure Firestore rules are active.');
    } finally {
      setLoadingData(false);
    }
  }, [onNotify, onSiteDataChanged]);

  useEffect(() => {
    let active = true;
    let redirectSettled = false;

    const handleUserSession = async (nextUser: User | null) => {
      if (!active) return;
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        const isOwner =
          nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
        const inAdmins = isOwner ? true : await checkIsAuthorizedAdmin(nextUser.uid);
        if (!active) return;
        setIsAuthorized(inAdmins);
        if (inAdmins) {
          await loadAdminData();
        }
      } else {
        setIsAuthorized(false);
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
  }, [loadAdminData]);

  const handlePasswordSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    if (!adminEmail.trim()) {
      setAuthError('Please enter your admin email address.');
      return;
    }
    if (!adminPassword) {
      setAuthError('Please enter your admin password.');
      return;
    }
    setSigningIn(true);
    try {
      await signInWithAdminPassword(adminEmail, adminPassword);
      setAdminPassword('');
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err, window.location.hostname));
    } finally {
      setSigningIn(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError('');
    setAuthNotice('');
    if (!adminEmail.trim()) {
      setAuthError('Enter your admin email above first, then click "Forgot password?".');
      return;
    }
    setSigningIn(true);
    try {
      await sendAdminPasswordReset(adminEmail);
      setAuthNotice(`Password reset link sent to ${adminEmail.trim()}. Check your inbox.`);
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err, window.location.hostname));
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthNotice('');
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

  const handleGoogleRedirectSignIn = async () => {
    setAuthError('');
    setAuthNotice('');
    setSigningIn(true);
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err, window.location.hostname));
      setSigningIn(false);
    }
  };

  const handleSendVerification = async () => {
    setAuthError('');
    setAuthNotice('');
    setSendingVerification(true);
    try {
      await sendVerificationToCurrentUser();
      setAuthNotice('Verification email sent! Click the link in your inbox, then press "I\'ve Verified — Check Again".');
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err, window.location.hostname));
    } finally {
      setSendingVerification(false);
    }
  };

  const handleCheckVerification = async () => {
    setAuthError('');
    setAuthNotice('');
    setCheckingVerification(true);
    try {
      const refreshed = await refreshCurrentUser();
      if (refreshed && refreshed.emailVerified) {
        setUser(refreshed);
        const isOwner =
          refreshed.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
        const inAdmins = isOwner ? true : await checkIsAuthorizedAdmin(refreshed.uid);
        setIsAuthorized(inAdmins);
        if (inAdmins) {
          await loadAdminData();
        }
      } else {
        setAuthError('Email is still not verified yet. Click the link sent to your inbox and try again.');
      }
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err, window.location.hostname));
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    onNotify('success', 'Signed out securely.');
  };

  const handleSeedStarter = async () => {
    if (!user || !user.email) return;
    setSeeding(true);
    try {
      await seedStarterContent({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || 'Hostel Owner',
        role: user.email === BOOTSTRAPPED_ADMIN_EMAIL ? 'owner' : 'admin',
      });
      await loadAdminData();
      onNotify('success', 'Starter rooms, facilities, gallery & settings saved to database!');
    } catch {
      onNotify('error', 'Could not load starter content.');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#140E0C] flex items-center justify-center text-[#C9BEB3] text-sm">
        Checking admin session...
      </div>
    );
  }

  // --- Login Gate ---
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
            Admin CMS Portal
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white mb-2">
            Hostel Owner Sign In
          </h1>
          <p className="text-sm text-[#C9BEB3] mb-6 leading-relaxed">
            Sign in with your admin password to manage rooms, pricing, photos, videos, enquiries, and bookings on any device.
          </p>

          {authError && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 mb-4 text-left leading-relaxed">
              {authError}
            </p>
          )}

          {authNotice && (
            <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 mb-4 text-left leading-relaxed">
              {authNotice}
            </p>
          )}

          <form onSubmit={handlePasswordSignIn} className="text-left space-y-3.5 mb-5">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8B98B] mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="owner@example.com"
                className="w-full px-4 py-3 rounded-xl bg-[#140E0C] border border-white/15 focus:border-[#D8B98B]/60 focus:outline-none text-sm text-white placeholder:text-[#8E8276]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="admin-password"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8B98B]"
                >
                  Password
                </label>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handlePasswordReset}
                  className="text-[11px] text-[#C9BEB3] hover:text-[#D8B98B] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full pl-4 pr-11 py-3 rounded-xl bg-[#140E0C] border border-white/15 focus:border-[#D8B98B]/60 focus:outline-none text-sm text-white placeholder:text-[#8E8276]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#C9BEB3] hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-3.5 px-6 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold glow-orange-btn transition-all cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              {signingIn ? 'Signing In...' : 'Sign in with Password'}
            </button>
          </form>

          <div className="flex items-center gap-3 mb-4">
            <span className="h-px flex-1 bg-white/10" />
            <span className="text-[11px] uppercase tracking-[0.16em] text-[#9E9185]">or</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-6 rounded-full bg-[#1C1411] hover:bg-[#2F201B] border border-white/15 disabled:opacity-60 text-white text-sm font-medium transition-all cursor-pointer mb-2.5"
          >
            Sign in with Google
          </button>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleRedirectSignIn}
            className="block w-full py-1.5 text-xs text-[#D8B98B] hover:text-white disabled:opacity-60 transition-colors cursor-pointer mb-3"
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

  // --- Email Verification Gate (for newly created Email/Password accounts) ---
  if (!user.emailVerified) {
    return (
      <div className="min-h-screen bg-[#140E0C] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-[#231815] border border-[#D8B98B]/30 rounded-3xl p-8 text-center">
          <MailCheck className="w-12 h-12 text-[#D8B98B] mx-auto mb-4" />
          <h1 className="font-serif text-2xl font-bold text-white mb-2">Verify Your Email</h1>
          <p className="text-sm text-[#C9BEB3] mb-5 leading-relaxed">
            Signed in as <span className="text-white">{user.email}</span>. For security, please verify your email address once before accessing hostel records.
          </p>

          {authError && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 mb-4 text-left leading-relaxed">
              {authError}
            </p>
          )}
          {authNotice && (
            <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 mb-4 text-left leading-relaxed">
              {authNotice}
            </p>
          )}

          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={sendingVerification}
              onClick={handleSendVerification}
              className="w-full py-3 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {sendingVerification ? 'Sending...' : 'Send Verification Email'}
            </button>
            <button
              type="button"
              disabled={checkingVerification}
              onClick={handleCheckVerification}
              className="w-full py-3 rounded-full bg-[#1C1411] hover:bg-[#2F201B] border border-white/15 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
            >
              {checkingVerification ? 'Checking...' : "I've Verified — Check Again"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs text-[#C9BEB3] hover:text-white cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Unauthorized Account Gate ---
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#140E0C] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-[#231815] border border-rose-500/30 rounded-3xl p-8 text-center">
          <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto mb-4" />
          <h1 className="font-serif text-2xl font-bold text-white mb-2">Access Restricted</h1>
          <p className="text-sm text-[#C9BEB3] mb-6 leading-relaxed">
            Signed in as <span className="text-white">{user.email}</span>, which is not listed as an authorized hostel administrator.
          </p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-3 rounded-full bg-[#B8512A] text-white text-sm font-semibold cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="text-xs text-[#C9BEB3] hover:text-white cursor-pointer"
            >
              Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  const publishedPhotos = gallery.filter((g) => g.mediaType === 'image' && g.isPublished).length;
  const publishedVideos = gallery.filter((g) => g.mediaType === 'video' && g.isPublished).length;
  const newEnquiries = enquiries.filter((e) => e.status === 'New').length;
  const pendingBookings = bookings.filter((b) => b.status === 'Pending').length;
  const pendingVisits = visits.filter((v) => v.status === 'Pending').length;
  const openTickets = maintenanceRequests.filter((t) => t.status !== 'Resolved').length;
  const availableRooms = rooms.filter((r) => r.availability === 'Available' || r.availability === 'Limited').length;
  const isEmptyDatabase = rooms.length === 0 && facilities.length === 0 && gallery.length === 0;

  return (
    <div className="min-h-screen bg-[#140E0C] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[#1C1411] border-r border-white/8 sticky top-0 h-screen">
        <div className="p-5 border-b border-white/8 flex items-center gap-3">
          <SafeImage src={settings.logoUrl} alt="Logo" className="h-9 w-auto object-contain rounded" />
          <div className="min-w-0">
            <p className="font-serif text-sm font-bold text-white truncate">Shiv Shakti</p>
            <p className="text-[11px] text-[#D8B98B]">Admin CMS</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#B8512A] text-white'
                    : 'text-[#C9BEB3] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/8 space-y-1">
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#C9BEB3] hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            View Live Website
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-rose-300 hover:bg-rose-500/15 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden bg-black/75 backdrop-blur-sm flex" onClick={() => setMobileMenuOpen(false)}>
          <aside onClick={(e) => e.stopPropagation()} className="w-64 bg-[#1C1411] border-r border-white/10 h-full flex flex-col">
            <div className="p-4 border-b border-white/8 flex items-center justify-between">
              <span className="font-serif font-bold text-white">Shiv Shakti CMS</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close sidebar" className="text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                      tab === item.id ? 'bg-[#B8512A] text-white' : 'text-[#C9BEB3] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/8">
              <button type="button" onClick={handleLogout} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-rose-300 cursor-pointer">
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#140E0C]/90 backdrop-blur-md border-b border-white/8 px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg border border-white/10 text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-[#EFE6DB]">
              Admin / <span className="text-white">{SIDEBAR_ITEMS.find((i) => i.id === tab)?.label}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Live Site
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto">
          {loadingData && (
            <div className="mb-6 text-xs text-[#D8B98B]">Syncing latest database records...</div>
          )}

          {isEmptyDatabase && tab === 'overview' && (
            <div className="mb-8 bg-[#231815] border border-[#D8B98B]/40 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Database className="w-6 h-6 text-[#D8B98B] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-semibold text-white">Initialize Your Database</h3>
                  <p className="text-sm text-[#C9BEB3]">
                    Load the starter rooms, facilities, gallery images, and website settings into your live database in one click.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedStarter}
                className="px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold whitespace-nowrap cursor-pointer shrink-0"
              >
                {seeding ? 'Loading...' : 'Load Starter Content'}
              </button>
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-serif text-3xl font-bold text-white">Welcome back</h1>
                <p className="text-sm text-[#C9BEB3] mt-1">
                  Manage your hostel website content, photos, videos, and incoming student enquiries.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Enquiries', value: enquiries.length, sub: `${newEnquiries} new` },
                  { label: 'Pending Bookings', value: pendingBookings, sub: `${bookings.length} total` },
                  { label: 'Scheduled Visits', value: pendingVisits, sub: `${visits.length} total` },
                  { label: 'Open Tickets', value: openTickets, sub: `${residents.length} residents` },
                  { label: 'Rooms Open', value: availableRooms, sub: `${rooms.length} room types` },
                  { label: 'Published Photos', value: publishedPhotos, sub: 'In gallery' },
                  { label: 'Published Videos', value: publishedVideos, sub: 'In video tour' },
                  { label: 'Facilities Listed', value: facilities.filter((f) => f.isPublished).length, sub: 'Visible on site' },
                ].map((stat) => (
                  <div key={stat.label} className="bg-[#231815] border border-white/10 rounded-2xl p-5">
                    <p className="text-xs text-[#C9BEB3]">{stat.label}</p>
                    <p className="text-3xl font-bold text-white tabular-nums mt-1">{stat.value}</p>
                    <p className="text-xs text-[#D8B98B] mt-1">{stat.sub}</p>
                  </div>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => setTab('photos')} className="px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold cursor-pointer">+ Upload Photo</button>
                <button type="button" onClick={() => setTab('videos')} className="px-5 py-2.5 rounded-full bg-[#231815] border border-white/15 hover:border-[#B8512A] text-white text-sm font-semibold cursor-pointer">+ Add Video</button>
                <button type="button" onClick={() => setTab('mess-menu')} className="px-5 py-2.5 rounded-full bg-[#231815] border border-white/15 hover:border-[#B8512A] text-white text-sm font-semibold cursor-pointer">Edit Mess Menu</button>
                <button type="button" onClick={() => setTab('visits')} className="px-5 py-2.5 rounded-full bg-[#231815] border border-white/15 hover:border-[#B8512A] text-white text-sm font-semibold cursor-pointer">View Scheduled Visits</button>
                <button type="button" onClick={() => setTab('residents')} className="px-5 py-2.5 rounded-full bg-[#231815] border border-white/15 hover:border-[#B8512A] text-white text-sm font-semibold cursor-pointer">Manage Residents</button>
                <button type="button" onClick={() => setTab('payments')} className="px-5 py-2.5 rounded-full bg-[#231815] border border-white/15 hover:border-[#B8512A] text-white text-sm font-semibold cursor-pointer">Rent &amp; Receipts</button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[#231815] border border-white/10 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-white">Recent Enquiries</h2>
                    <button type="button" onClick={() => setTab('enquiries')} className="text-xs text-[#DE7E52] cursor-pointer">View all</button>
                  </div>
                  {enquiries.length === 0 ? (
                    <p className="text-sm text-[#C9BEB3]">No enquiries received yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {enquiries.slice(0, 4).map((e) => (
                        <div key={e.id} className="flex items-center justify-between gap-3 py-2 border-b border-white/6 last:border-0">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{e.fullName}</p>
                            <p className="text-xs text-[#C9BEB3] truncate">{e.roomPreference} · {e.phone}</p>
                          </div>
                          <span className="text-xs text-[#D8B98B] shrink-0">{e.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#231815] border border-white/10 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-white">Recent Bookings</h2>
                    <button type="button" onClick={() => setTab('bookings')} className="text-xs text-[#DE7E52] cursor-pointer">View all</button>
                  </div>
                  {bookings.length === 0 ? (
                    <p className="text-sm text-[#C9BEB3]">No booking requests received yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {bookings.slice(0, 4).map((b) => (
                        <div key={b.id} className="flex items-center justify-between gap-3 py-2 border-b border-white/6 last:border-0">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{b.fullName} <span className="font-mono text-xs text-[#D8B98B]">{b.reference}</span></p>
                            <p className="text-xs text-[#C9BEB3] truncate">{b.roomType} · {formatTimestamp(b.createdAt)}</p>
                          </div>
                          <span className="text-xs text-[#D8B98B] shrink-0">{b.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'photos' && <MediaManager items={gallery} mode="image" onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'videos' && <MediaManager items={gallery} mode="video" onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'rooms' && <RoomsManager rooms={rooms} onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'facilities' && <FacilitiesManager facilities={facilities} onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'mess-menu' && <MessMenuManager menu={messMenu} onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'visits' && <VisitsManager visits={visits} onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'landmarks' && <LandmarksManager landmarks={landmarks} onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'reviews' && <TestimonialsManager testimonials={testimonials} onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'faqs' && <FaqsManager faqs={faqs} onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'residents' && (
            <ResidentPortalManager
              residents={residents}
              notices={notices}
              maintenanceRequests={maintenanceRequests}
              adminEmail={user.email || ''}
              onRefresh={loadAdminData}
              onNotify={onNotify}
            />
          )}
          {tab === 'payments' && (
            <RentPaymentsManager
              payments={rentPayments}
              residents={residents}
              settings={settings}
              onRefresh={loadAdminData}
              onNotify={onNotify}
            />
          )}
          {tab === 'enquiries' && <EnquiriesManager enquiries={enquiries} onRefresh={loadAdminData} onNotify={onNotify} />}
          {tab === 'bookings' && <BookingsManager bookings={bookings} onRefresh={loadAdminData} onNotify={onNotify} />}
          {(tab === 'about' || tab === 'contact' || tab === 'settings' || tab === 'guide') && (
            <SettingsManager section={tab} settings={settings} onRefresh={loadAdminData} onNotify={onNotify} />
          )}

          {tab === 'profile' && (
            <div className="max-w-lg bg-[#231815] border border-white/10 rounded-2xl p-6 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-white">Admin Profile</h2>
              <div className="text-sm space-y-2 text-[#C9BEB3]">
                <p>Name: <span className="text-white">{user.displayName || 'Hostel Owner'}</span></p>
                <p>Email: <span className="text-white">{user.email}</span></p>
                <p>Role: <span className="text-[#D8B98B]">{user.email === BOOTSTRAPPED_ADMIN_EMAIL ? 'Owner' : 'Administrator'}</span></p>
              </div>
              <button type="button" onClick={handleLogout} className="px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer">
                Sign Out
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  Eye,
  EyeOff,
  MessageCircle,
  Pencil,
  Pin,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_MESS_MENU,
  FAQ_CATEGORIES,
  LANDMARK_CATEGORIES,
} from '../../data/defaults';
import {
  deleteFaq,
  deleteLandmark,
  deleteMaintenanceRequest,
  deleteNotice,
  deleteResident,
  deleteTestimonial,
  deleteVisitRequest,
  saveFaq,
  saveLandmark,
  saveMessMenuWeek,
  saveNotice,
  saveResident,
  saveTestimonial,
  updateMaintenanceStatus,
  updateVisitStatus,
} from '../../lib/hostelService';
import {
  FaqCategory,
  FaqRecord,
  LandmarkCategory,
  LandmarkRecord,
  MaintenanceRequestRecord,
  MaintenanceStatus,
  MessMenuDayRecord,
  NoticeCategory,
  NoticeRecord,
  RentStatus,
  ResidentRecord,
  TestimonialRecord,
  VisitRequestRecord,
  VisitStatus,
} from '../../types/hostel';
import { buildWhatsAppHref, formatTimestamp } from '../../utils/validation';

interface CommonProps {
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

// ============================================================
// 1. MESS MENU MANAGER
// ============================================================

export function MessMenuManager({
  menu,
  onRefresh,
  onNotify,
}: CommonProps & { menu: MessMenuDayRecord[] }) {
  const initialDays = menu.length === 7 ? menu : DEFAULT_MESS_MENU;
  const [days, setDays] = useState<Omit<MessMenuDayRecord, 'updatedAt'>[]>(
    initialDays.map((d) => ({
      id: d.id,
      day: d.day,
      breakfast: d.breakfast,
      lunch: d.lunch,
      snacks: d.snacks,
      dinner: d.dinner,
      displayOrder: d.displayOrder,
    }))
  );
  const [saving, setSaving] = useState(false);

  const updateField = (
    idx: number,
    field: 'breakfast' | 'lunch' | 'snacks' | 'dinner',
    value: string
  ) => {
    setDays((prev) =>
      prev.map((d, i) => (i === idx ? { ...d, [field]: value } : d))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveMessMenuWeek(days);
      await onRefresh();
      onNotify('success', 'Weekly mess menu saved to website.');
    } catch {
      onNotify('error', 'Could not save mess menu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Weekly Mess Menu</h2>
          <p className="text-sm text-[#C9BEB3]">
            Update daily Breakfast, Lunch, Evening Snacks, and Dinner shown on the homepage.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold glow-orange-btn cursor-pointer shrink-0"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Weekly Menu'}
        </button>
      </div>

      <div className="space-y-4">
        {days.map((day, idx) => (
          <div
            key={day.id}
            className="bg-[#231815] border border-white/10 rounded-2xl p-5 space-y-3"
          >
            <h3 className="font-serif text-lg font-bold text-[#D8B98B]">{day.day}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(
                [
                  ['breakfast', 'Breakfast'],
                  ['lunch', 'Lunch'],
                  ['snacks', 'Evening Snacks'],
                  ['dinner', 'Dinner'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-xs text-[#EFE6DB] mb-1">{label}</label>
                  <input
                    type="text"
                    value={day[field]}
                    onChange={(e) => updateField(idx, field, e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// 2. VISIT REQUESTS MANAGER
// ============================================================

const VISIT_STATUSES: VisitStatus[] = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];

export function VisitsManager({
  visits,
  onRefresh,
  onNotify,
}: CommonProps & { visits: VisitRequestRecord[] }) {
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const handleStatusChange = async (visit: VisitRequestRecord, status: VisitStatus) => {
    setSavingId(visit.id);
    try {
      await updateVisitStatus(
        visit.id,
        status,
        notesMap[visit.id] ?? visit.adminNotes ?? ''
      );
      await onRefresh();
      onNotify('success', `Visit ${visit.reference} marked ${status}.`);
    } catch {
      onNotify('error', 'Could not update visit status.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (visit: VisitRequestRecord) => {
    try {
      await deleteVisitRequest(visit.id);
      await onRefresh();
      onNotify('success', 'Visit request deleted.');
    } catch {
      onNotify('error', 'Could not delete visit request.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-white">Scheduled Hostel Visits</h2>
        <p className="text-sm text-[#C9BEB3]">
          Confirm tour appointments and message visitors directly on WhatsApp.
        </p>
      </div>

      {visits.length === 0 ? (
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-8 text-center text-sm text-[#C9BEB3]">
          No hostel visit requests yet.
        </div>
      ) : (
        <div className="space-y-4">
          {visits.map((v) => {
            const waHref = buildWhatsAppHref(
              v.phone,
              `Hello ${v.fullName}, this is Shiv Shakti Boys Hostel regarding your visit request ${v.reference} on ${v.visitDate} (${v.timeSlot}). Your tour slot is confirmed!`
            );
            return (
              <div
                key={v.id}
                className="bg-[#231815] border border-white/10 rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-white">{v.fullName}</h3>
                      <span className="font-mono text-xs text-[#D8B98B]">{v.reference}</span>
                      <span className="text-xs text-[#C9BEB3]">
                        {v.visitorsCount} visitor{v.visitorsCount > 1 ? 's' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-[#C9BEB3] mt-1">
                      {v.visitDate} &middot; {v.timeSlot} &middot; Interest: <span className="text-white">{v.roomInterest}</span>
                    </p>
                    <p className="text-xs text-[#C9BEB3] mt-0.5">
                      {v.phone}{v.email ? ` · ${v.email}` : ''} &middot; Requested {formatTimestamp(v.createdAt)}
                    </p>
                    {v.notes && <p className="text-xs text-[#EFE6DB] mt-2">{v.notes}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={v.status}
                      disabled={savingId === v.id}
                      onChange={(e) => handleStatusChange(v, e.target.value as VisitStatus)}
                      className="px-3 py-1.5 rounded-xl bg-[#140E0C] border border-white/15 text-xs text-white cursor-pointer"
                    >
                      {VISIT_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-xs font-semibold text-emerald-300"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(v)}
                      aria-label={`Delete visit ${v.reference}`}
                      className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={notesMap[v.id] ?? v.adminNotes ?? ''}
                    onChange={(e) => setNotesMap((prev) => ({ ...prev, [v.id]: e.target.value }))}
                    placeholder="Admin notes (e.g., Warden will meet at main gate)"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#140E0C] border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={savingId === v.id}
                    onClick={() => handleStatusChange(v, v.status)}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================
// 3. NEARBY LANDMARKS MANAGER
// ============================================================

export function LandmarksManager({
  landmarks,
  onRefresh,
  onNotify,
}: CommonProps & { landmarks: LandmarkRecord[] }) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<LandmarkRecord | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<LandmarkCategory>('College');
  const [distance, setDistance] = useState('');
  const [commuteTime, setCommuteTime] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory('College');
    setDistance('');
    setCommuteTime('');
    setIsPublished(true);
    setEditorOpen(true);
  };

  const openEdit = (item: LandmarkRecord) => {
    setEditing(item);
    setName(item.name);
    setCategory(item.category);
    setDistance(item.distance);
    setCommuteTime(item.commuteTime);
    setIsPublished(item.isPublished);
    setEditorOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !distance.trim()) {
      onNotify('error', 'Please enter a landmark name and distance.');
      return;
    }
    setSaving(true);
    try {
      await saveLandmark(
        {
          name,
          category,
          distance,
          commuteTime: commuteTime.trim() || '5 min walk',
          isPublished,
          displayOrder: editing ? editing.displayOrder : landmarks.length + 1,
        },
        editing?.id
      );
      await onRefresh();
      setEditorOpen(false);
      onNotify('success', 'Landmark saved.');
    } catch {
      onNotify('error', 'Could not save landmark.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Nearby Landmarks</h2>
          <p className="text-sm text-[#C9BEB3]">
            Highlight nearby colleges, coaching hubs, transit stops, hospitals, and markets.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Landmark
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {landmarks.map((lm) => (
          <div key={lm.id} className="bg-[#231815] border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold text-[#D8B98B]">{lm.category}</span>
              <h3 className="text-base font-semibold text-white mt-0.5">{lm.name}</h3>
              <p className="text-xs text-[#C9BEB3] mt-1">{lm.distance} &middot; {lm.commuteTime}</p>
            </div>
            <div className="flex items-center justify-between border-t border-white/8 pt-3">
              <span className={`text-[11px] ${lm.isPublished ? 'text-emerald-300' : 'text-[#C9BEB3]'}`}>
                {lm.isPublished ? 'Published' : 'Hidden'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await saveLandmark({ ...lm, isPublished: !lm.isPublished }, lm.id);
                    await onRefresh();
                  }}
                  aria-label="Toggle visibility"
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-[#D8B98B] cursor-pointer"
                >
                  {lm.isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button type="button" onClick={() => openEdit(lm)} aria-label="Edit" className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white cursor-pointer">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteLandmark(lm.id);
                    await onRefresh();
                    onNotify('success', 'Landmark removed.');
                  }}
                  aria-label="Delete"
                  className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setEditorOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#231815] border border-white/15 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-white">{editing ? 'Edit Landmark' : 'Add Landmark'}</h3>
              <button type="button" onClick={() => setEditorOpen(false)} className="text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Place Name *</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as LandmarkCategory)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white">
                {LANDMARK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Distance *</label>
                <input value={distance} onChange={(e) => setDistance(e.target.value)} placeholder="e.g., 450 m" className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Commute Time</label>
                <input value={commuteTime} onChange={(e) => setCommuteTime(e.target.value)} placeholder="e.g., 5 min walk" className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="accent-[#B8512A] w-4 h-4" />
              Published
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button type="button" onClick={() => setEditorOpen(false)} className="px-4 py-2 rounded-full border border-white/15 text-xs text-white cursor-pointer">Cancel</button>
              <button type="button" disabled={saving} onClick={handleSave} className="px-5 py-2 rounded-full bg-[#B8512A] text-xs font-semibold text-white cursor-pointer">{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// 4. TESTIMONIALS MANAGER
// ============================================================

export function TestimonialsManager({
  testimonials,
  onRefresh,
  onNotify,
}: CommonProps & { testimonials: TestimonialRecord[] }) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<TestimonialRecord | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');
  const [roomType, setRoomType] = useState('Double Sharing');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setRole('Student');
    setRating(5);
    setQuote('');
    setRoomType('Double Sharing');
    setIsPublished(true);
    setEditorOpen(true);
  };

  const openEdit = (t: TestimonialRecord) => {
    setEditing(t);
    setName(t.name);
    setRole(t.role);
    setRating(t.rating);
    setQuote(t.quote);
    setRoomType(t.roomType || '');
    setIsPublished(t.isPublished);
    setEditorOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !quote.trim()) {
      onNotify('error', 'Please enter reviewer name and quote.');
      return;
    }
    setSaving(true);
    try {
      await saveTestimonial(
        {
          name,
          role: role.trim() || 'Resident',
          rating,
          quote,
          roomType,
          isPublished,
          displayOrder: editing ? editing.displayOrder : testimonials.length + 1,
        },
        editing?.id
      );
      await onRefresh();
      setEditorOpen(false);
      onNotify('success', 'Review saved.');
    } catch {
      onNotify('error', 'Could not save review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Reviews &amp; Testimonials</h2>
          <p className="text-sm text-[#C9BEB3]">
            Add verified student and parent feedback with star ratings.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn cursor-pointer shrink-0">
          <Plus className="w-4 h-4" /> Add Review
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {testimonials.map((t) => (
          <div key={t.id} className="bg-[#231815] border border-white/10 rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-0.5 text-[#D8B98B]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`w-3.5 h-3.5 ${i < t.rating ? 'fill-[#D8B98B]' : 'text-white/15'}`} />
                ))}
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => openEdit(t)} aria-label="Edit review" className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteTestimonial(t.id);
                    await onRefresh();
                    onNotify('success', 'Review deleted.');
                  }}
                  aria-label="Delete review"
                  className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-sm text-[#EFE6DB] leading-relaxed flex-1">&ldquo;{t.quote}&rdquo;</p>
            <div className="flex items-center justify-between text-xs text-[#C9BEB3] border-t border-white/8 pt-3">
              <span><strong className="text-white">{t.name}</strong> &middot; {t.role}</span>
              <span className={t.isPublished ? 'text-emerald-300' : ''}>{t.isPublished ? 'Published' : 'Draft'}</span>
            </div>
          </div>
        ))}
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setEditorOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#231815] border border-white/15 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-white">{editing ? 'Edit Review' : 'Add Review'}</h3>
              <button type="button" onClick={() => setEditorOpen(false)} className="text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Name *</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Star Rating</label>
                <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Role / Course</label>
                <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="B.Tech Student / Parent" className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Room Type</label>
                <input value={roomType} onChange={(e) => setRoomType(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Quote *</label>
              <textarea rows={3} value={quote} onChange={(e) => setQuote(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white resize-none" />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="accent-[#B8512A] w-4 h-4" />
              Published
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button type="button" onClick={() => setEditorOpen(false)} className="px-4 py-2 rounded-full border border-white/15 text-xs text-white cursor-pointer">Cancel</button>
              <button type="button" disabled={saving} onClick={handleSave} className="px-5 py-2 rounded-full bg-[#B8512A] text-xs font-semibold text-white cursor-pointer">{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// 5. RULES & FAQS MANAGER
// ============================================================

const EDITABLE_FAQ_CATEGORIES = FAQ_CATEGORIES.filter((c) => c !== 'All') as FaqCategory[];

export function FaqsManager({
  faqs,
  onRefresh,
  onNotify,
}: CommonProps & { faqs: FaqRecord[] }) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<FaqRecord | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState<FaqCategory>('Rules & Timings');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setQuestion('');
    setAnswer('');
    setCategory('Rules & Timings');
    setIsPublished(true);
    setEditorOpen(true);
  };

  const openEdit = (f: FaqRecord) => {
    setEditing(f);
    setQuestion(f.question);
    setAnswer(f.answer);
    setCategory(f.category);
    setIsPublished(f.isPublished);
    setEditorOpen(true);
  };

  const handleSave = async () => {
    if (!question.trim() || !answer.trim()) {
      onNotify('error', 'Please enter both question and answer.');
      return;
    }
    setSaving(true);
    try {
      await saveFaq(
        {
          question,
          answer,
          category,
          isPublished,
          displayOrder: editing ? editing.displayOrder : faqs.length + 1,
        },
        editing?.id
      );
      await onRefresh();
      setEditorOpen(false);
      onNotify('success', 'Rule/FAQ saved.');
    } catch {
      onNotify('error', 'Could not save FAQ.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Hostel Rules &amp; FAQs</h2>
          <p className="text-sm text-[#C9BEB3]">
            Keep entry timings, security deposit terms, and policy answers transparent.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn cursor-pointer shrink-0">
          <Plus className="w-4 h-4" /> Add Rule / FAQ
        </button>
      </div>

      <div className="space-y-3">
        {faqs.map((f) => (
          <div key={f.id} className="bg-[#231815] border border-white/10 rounded-2xl p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-[#D8B98B]">{f.category}</span>
              <h3 className="text-base font-semibold text-white">{f.question}</h3>
              <p className="text-sm text-[#C9BEB3] leading-relaxed">{f.answer}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={() => openEdit(f)} aria-label="Edit FAQ" className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
              <button
                type="button"
                onClick={async () => {
                  await deleteFaq(f.id);
                  await onRefresh();
                  onNotify('success', 'FAQ deleted.');
                }}
                aria-label="Delete FAQ"
                className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setEditorOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[#231815] border border-white/15 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-white">{editing ? 'Edit FAQ' : 'Add FAQ'}</h3>
              <button type="button" onClick={() => setEditorOpen(false)} className="text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as FaqCategory)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white">
                {EDITABLE_FAQ_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Question *</label>
              <input value={question} onChange={(e) => setQuestion(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Answer *</label>
              <textarea rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white resize-none" />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="accent-[#B8512A] w-4 h-4" />
              Published
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button type="button" onClick={() => setEditorOpen(false)} className="px-4 py-2 rounded-full border border-white/15 text-xs text-white cursor-pointer">Cancel</button>
              <button type="button" disabled={saving} onClick={handleSave} className="px-5 py-2 rounded-full bg-[#B8512A] text-xs font-semibold text-white cursor-pointer">{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// 6. RESIDENT PORTAL MANAGER (Residents, Notices, Maintenance)
// ============================================================

const NOTICE_CATEGORIES: NoticeCategory[] = ['General', 'Mess', 'Maintenance', 'Fee Reminder', 'Event'];
const RENT_STATUSES: RentStatus[] = ['Paid', 'Due', 'Overdue'];
const MAINTENANCE_STATUSES: MaintenanceStatus[] = ['Open', 'In Progress', 'Resolved'];

export function ResidentPortalManager({
  residents,
  notices,
  maintenanceRequests,
  adminEmail,
  onRefresh,
  onNotify,
}: CommonProps & {
  residents: ResidentRecord[];
  notices: NoticeRecord[];
  maintenanceRequests: MaintenanceRequestRecord[];
  adminEmail: string;
}) {
  const [subTab, setSubTab] = useState<'residents' | 'notices' | 'tickets'>('residents');

  // Resident modal
  const [resModal, setResModal] = useState(false);
  const [editingRes, setEditingRes] = useState<ResidentRecord | null>(null);
  const [rName, setRName] = useState('');
  const [rEmail, setREmail] = useState('');
  const [rPhone, setRPhone] = useState('');
  const [rRoomNo, setRRoomNo] = useState('');
  const [rRoomType, setRRoomType] = useState('Double Sharing');
  const [rRent, setRRent] = useState(0);
  const [rDueDate, setRDueDate] = useState('5th of Month');
  const [rStatus, setRStatus] = useState<RentStatus>('Due');
  const [rLastPaid, setRLastPaid] = useState('');
  const [rActive, setRActive] = useState(true);

  // Notice modal
  const [notModal, setNotModal] = useState(false);
  const [editingNot, setEditingNot] = useState<NoticeRecord | null>(null);
  const [nTitle, setNTitle] = useState('');
  const [nMessage, setNMessage] = useState('');
  const [nCategory, setNCategory] = useState<NoticeCategory>('General');
  const [nPinned, setNPinned] = useState(false);
  const [nPublished, setNPublished] = useState(true);

  // Ticket notes
  const [ticketNotes, setTicketNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const openResCreate = (prefillEmail?: string) => {
    setEditingRes(null);
    setRName(prefillEmail ? 'Demo Resident' : '');
    setREmail(prefillEmail || '');
    setRPhone('');
    setRRoomNo('101');
    setRRoomType('Single Sharing');
    setRRent(8500);
    setRDueDate('5th of Month');
    setRStatus('Paid');
    setRLastPaid(new Date().toISOString().split('T')[0]);
    setRActive(true);
    setResModal(true);
  };

  const openResEdit = (r: ResidentRecord) => {
    setEditingRes(r);
    setRName(r.name);
    setREmail(r.email);
    setRPhone(r.phone);
    setRRoomNo(r.roomNumber);
    setRRoomType(r.roomType);
    setRRent(r.monthlyRent);
    setRDueDate(r.dueDate);
    setRStatus(r.rentStatus);
    setRLastPaid(r.lastPaidDate || '');
    setRActive(r.isActive);
    setResModal(true);
  };

  const handleSaveResident = async () => {
    if (!rName.trim() || !rEmail.trim()) {
      onNotify('error', 'Name and Google email are required.');
      return;
    }
    setSaving(true);
    try {
      await saveResident(
        {
          name: rName,
          email: rEmail.trim().toLowerCase(),
          phone: rPhone,
          roomNumber: rRoomNo,
          roomType: rRoomType,
          monthlyRent: rRent,
          dueDate: rDueDate,
          rentStatus: rStatus,
          lastPaidDate: rLastPaid,
          isActive: rActive,
        },
        editingRes?.id
      );
      await onRefresh();
      setResModal(false);
      onNotify('success', 'Resident saved.');
    } catch {
      onNotify('error', 'Could not save resident.');
    } finally {
      setSaving(false);
    }
  };

  const openNotCreate = () => {
    setEditingNot(null);
    setNTitle('');
    setNMessage('');
    setNCategory('General');
    setNPinned(false);
    setNPublished(true);
    setNotModal(true);
  };

  const openNotEdit = (n: NoticeRecord) => {
    setEditingNot(n);
    setNTitle(n.title);
    setNMessage(n.message);
    setNCategory(n.category);
    setNPinned(n.isPinned);
    setNPublished(n.isPublished);
    setNotModal(true);
  };

  const handleSaveNotice = async () => {
    if (!nTitle.trim() || !nMessage.trim()) {
      onNotify('error', 'Notice title and message are required.');
      return;
    }
    setSaving(true);
    try {
      await saveNotice(
        {
          title: nTitle,
          message: nMessage,
          category: nCategory,
          isPinned: nPinned,
          isPublished: nPublished,
        },
        editingNot?.id
      );
      await onRefresh();
      setNotModal(false);
      onNotify('success', 'Notice posted.');
    } catch {
      onNotify('error', 'Could not save notice.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Residents &amp; Portal</h2>
          <p className="text-sm text-[#C9BEB3]">
            Link residents by their Gmail for access to <span className="text-[#D8B98B]">/resident</span>, post notices, and resolve tickets.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#231815] border border-white/10 p-1 rounded-full self-start">
          {(
            [
              ['residents', `Residents (${residents.length})`],
              ['notices', `Notices (${notices.length})`],
              ['tickets', `Tickets (${maintenanceRequests.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                subTab === id ? 'bg-[#B8512A] text-white' : 'text-[#C9BEB3] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-tab: Residents */}
      {subTab === 'residents' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => openResCreate()} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold cursor-pointer">
              <Plus className="w-4 h-4" /> Add Resident
            </button>
            {adminEmail && !residents.some((r) => r.email.toLowerCase() === adminEmail.toLowerCase()) && (
              <button
                type="button"
                onClick={() => openResCreate(adminEmail)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#D8B98B]/40 text-[#D8B98B] text-xs font-semibold hover:bg-[#D8B98B]/10 cursor-pointer"
              >
                Add Yourself ({adminEmail}) to Preview Portal
              </button>
            )}
          </div>

          {residents.length === 0 ? (
            <div className="bg-[#231815] border border-white/10 rounded-2xl p-8 text-center text-sm text-[#C9BEB3]">
              No residents added yet. Add a resident Gmail so they can sign in to /resident.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {residents.map((r) => (
                <div key={r.id} className="bg-[#231815] border border-white/10 rounded-2xl p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-white">{r.name}</h3>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/5 text-[#D8B98B]">
                        Room {r.roomNumber}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          r.rentStatus === 'Paid'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : r.rentStatus === 'Overdue'
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-[#D8B98B]/15 text-[#D8B98B]'
                        }`}
                      >
                        {r.rentStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#C9BEB3] truncate">{r.email}</p>
                    <p className="text-xs text-[#C9BEB3] tabular-nums">
                      ₹{r.monthlyRent.toLocaleString('en-IN')}/mo &middot; Due: {r.dueDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => openResEdit(r)} aria-label="Edit resident" className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteResident(r.id);
                        await onRefresh();
                        onNotify('success', 'Resident deleted.');
                      }}
                      aria-label="Delete resident"
                      className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab: Notices */}
      {subTab === 'notices' && (
        <div className="space-y-4">
          <button type="button" onClick={openNotCreate} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold cursor-pointer">
            <Plus className="w-4 h-4" /> Post Notice
          </button>

          <div className="space-y-3">
            {notices.map((n) => (
              <div key={n.id} className="bg-[#231815] border border-white/10 rounded-2xl p-5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-[#D8B98B]">{n.category}</span>
                    {n.isPinned && <Pin className="w-3 h-3 text-[#D8B98B]" />}
                    <span className="text-[11px] text-[#C9BEB3]">{n.isPublished ? 'Published' : 'Draft'}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white">{n.title}</h3>
                  <p className="text-sm text-[#C9BEB3]">{n.message}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button type="button" onClick={() => openNotEdit(n)} aria-label="Edit notice" className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteNotice(n.id);
                      await onRefresh();
                      onNotify('success', 'Notice deleted.');
                    }}
                    aria-label="Delete notice"
                    className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab: Maintenance Tickets */}
      {subTab === 'tickets' && (
        <div className="space-y-4">
          {maintenanceRequests.length === 0 ? (
            <div className="bg-[#231815] border border-white/10 rounded-2xl p-8 text-center text-sm text-[#C9BEB3]">
              No maintenance tickets submitted yet.
            </div>
          ) : (
            maintenanceRequests.map((t) => (
              <div key={t.id} className="bg-[#231815] border border-white/10 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-white">{t.title}</h3>
                      <span className="text-xs text-[#D8B98B]">Room {t.roomNumber}</span>
                      <span className="text-xs text-[#C9BEB3]">{t.category}</span>
                      {t.priority === 'Urgent' && (
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">Urgent</span>
                      )}
                    </div>
                    <p className="text-xs text-[#C9BEB3] mt-0.5">
                      By {t.residentName} ({t.residentEmail}) &middot; {formatTimestamp(t.createdAt)}
                    </p>
                    <p className="text-sm text-[#EFE6DB] mt-2">{t.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={t.status}
                      onChange={async (e) => {
                        await updateMaintenanceStatus(
                          t.id,
                          e.target.value as MaintenanceStatus,
                          ticketNotes[t.id] ?? t.adminNotes ?? ''
                        );
                        await onRefresh();
                        onNotify('success', 'Ticket status updated.');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#140E0C] border border-white/15 text-xs text-white cursor-pointer"
                    >
                      {MAINTENANCE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteMaintenanceRequest(t.id);
                        await onRefresh();
                        onNotify('success', 'Ticket deleted.');
                      }}
                      aria-label="Delete ticket"
                      className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    value={ticketNotes[t.id] ?? t.adminNotes ?? ''}
                    onChange={(e) => setTicketNotes((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="Warden update note visible to resident..."
                    className="flex-1 px-3 py-2 rounded-xl bg-[#140E0C] border border-white/10 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await updateMaintenanceStatus(t.id, t.status, ticketNotes[t.id] ?? t.adminNotes ?? '');
                      await onRefresh();
                      onNotify('success', 'Note saved.');
                    }}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Resident Modal */}
      {resModal && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setResModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-[#231815] border border-white/15 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-white">{editingRes ? 'Edit Resident' : 'Add Resident'}</h3>
              <button type="button" onClick={() => setResModal(false)} className="text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Full Name *</label>
                <input value={rName} onChange={(e) => setRName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Google Email (for Portal Login) *</label>
                <input type="email" value={rEmail} onChange={(e) => setREmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Phone</label>
                <input value={rPhone} onChange={(e) => setRPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Room Number</label>
                <input value={rRoomNo} onChange={(e) => setRRoomNo(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Room Type</label>
                <input value={rRoomType} onChange={(e) => setRRoomType(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Monthly Rent (₹)</label>
                <input type="number" min={0} value={rRent} onChange={(e) => setRRent(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white tabular-nums" />
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Rent Status</label>
                <select value={rStatus} onChange={(e) => setRStatus(e.target.value as RentStatus)} className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white">
                  {RENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#EFE6DB] mb-1">Next Due Date</label>
                <input value={rDueDate} onChange={(e) => setRDueDate(e.target.value)} placeholder="5th of Month" className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Last Paid Date (optional)</label>
              <input value={rLastPaid} onChange={(e) => setRLastPaid(e.target.value)} placeholder="YYYY-MM-DD" className="w-full px-3 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
              <input type="checkbox" checked={rActive} onChange={(e) => setRActive(e.target.checked)} className="accent-[#B8512A] w-4 h-4" />
              Active Resident
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button type="button" onClick={() => setResModal(false)} className="px-4 py-2 rounded-full border border-white/15 text-xs text-white cursor-pointer">Cancel</button>
              <button type="button" disabled={saving} onClick={handleSaveResident} className="px-5 py-2 rounded-full bg-[#B8512A] text-xs font-semibold text-white cursor-pointer">{saving ? 'Saving...' : 'Save Resident'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Notice Modal */}
      {notModal && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setNotModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[#231815] border border-white/15 rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-white">{editingNot ? 'Edit Notice' : 'Post Notice'}</h3>
              <button type="button" onClick={() => setNotModal(false)} className="text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Category</label>
              <select value={nCategory} onChange={(e) => setNCategory(e.target.value as NoticeCategory)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white">
                {NOTICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Title *</label>
              <input value={nTitle} onChange={(e) => setNTitle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#EFE6DB] mb-1">Message *</label>
              <textarea rows={4} value={nMessage} onChange={(e) => setNMessage(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white resize-none" />
            </div>
            <div className="flex items-center gap-6">
              <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
                <input type="checkbox" checked={nPinned} onChange={(e) => setNPinned(e.target.checked)} className="accent-[#D8B98B] w-4 h-4" />
                Pin notice
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-white cursor-pointer">
                <input type="checkbox" checked={nPublished} onChange={(e) => setNPublished(e.target.checked)} className="accent-[#B8512A] w-4 h-4" />
                Published
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button type="button" onClick={() => setNotModal(false)} className="px-4 py-2 rounded-full border border-white/15 text-xs text-white cursor-pointer">Cancel</button>
              <button type="button" disabled={saving} onClick={handleSaveNotice} className="px-5 py-2 rounded-full bg-[#B8512A] text-xs font-semibold text-white cursor-pointer">{saving ? 'Saving...' : 'Save Notice'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

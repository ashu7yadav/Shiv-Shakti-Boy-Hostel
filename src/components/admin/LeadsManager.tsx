import { useMemo, useState } from 'react';
import { MessageCircle, Phone, Search, Trash2 } from 'lucide-react';
import {
  deleteBookingRequest,
  deleteEnquiry,
  updateBookingStatus,
  updateEnquiryStatus,
} from '../../lib/hostelService';
import {
  BookingRequestRecord,
  BookingStatus,
  EnquiryRecord,
  EnquiryStatus,
} from '../../types/hostel';
import { buildWhatsAppHref, formatTimestamp } from '../../utils/validation';

const ENQUIRY_STATUSES: EnquiryStatus[] = ['New', 'Contacted', 'Resolved'];
const BOOKING_STATUSES: BookingStatus[] = [
  'Pending',
  'Contacted',
  'Approved',
  'Rejected',
  'Completed',
];

export function EnquiriesManager({
  enquiries,
  onRefresh,
  onNotify,
}: {
  enquiries: EnquiryRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<EnquiryRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      const matchStatus = statusFilter === 'All' || item.status === statusFilter;
      const matchSearch =
        !q ||
        item.fullName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.roomPreference.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [enquiries, search, statusFilter]);

  const handleStatusSave = async (item: EnquiryRecord, nextStatus: EnquiryStatus) => {
    try {
      await updateEnquiryStatus(item.id, nextStatus, notesDraft[item.id] ?? item.adminNotes ?? '');
      await onRefresh();
      onNotify('success', `Enquiry marked as ${nextStatus}.`);
    } catch {
      onNotify('error', 'Could not update enquiry status.');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteEnquiry(confirmDelete.id);
      await onRefresh();
      setConfirmDelete(null);
      onNotify('success', 'Enquiry deleted.');
    } catch {
      onNotify('error', 'Could not delete enquiry.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-white">Manage Enquiries</h2>
        <p className="text-sm text-[#C9BEB3]">
          Review visitor questions, follow up on WhatsApp or phone, and track responses.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#C9BEB3] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or room..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#231815] border border-white/10 text-sm text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#231815] border border-white/10 text-sm text-white"
        >
          <option value="All">All Statuses</option>
          {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-10 text-center text-[#C9BEB3] text-sm">
          No enquiries found yet.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const waHref = buildWhatsAppHref(
              item.phone,
              `Hello ${item.fullName}, thank you for contacting Shiv Shakti Boys Hostel regarding ${item.roomPreference || 'room availability'}.`
            );
            return (
              <div key={item.id} className="bg-[#231815] border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-white">{item.fullName}</h3>
                      <span className="text-xs text-[#D8B98B]">{item.roomPreference || 'Any Room'}</span>
                      <span className="text-xs text-[#C9BEB3]">· {formatTimestamp(item.createdAt)}</span>
                    </div>
                    <p className="text-xs text-[#C9BEB3] mt-1 tabular-nums">
                      {item.phone}{item.email ? ` · ${item.email}` : ''}{item.moveInDate ? ` · Move-in: ${item.moveInDate}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`tel:${item.phone}`}
                      aria-label={`Call ${item.fullName}`}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`WhatsApp ${item.fullName}`}
                        className="p-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item)}
                      aria-label={`Delete enquiry from ${item.fullName}`}
                      className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {item.message && (
                  <p className="text-sm text-[#EFE6DB] bg-[#140E0C]/70 rounded-xl p-3.5 leading-relaxed">
                    {item.message}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    placeholder="Private admin note..."
                    value={notesDraft[item.id] ?? item.adminNotes ?? ''}
                    onChange={(e) => setNotesDraft((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    className="flex-1 px-3.5 py-2 rounded-xl bg-[#140E0C] border border-white/10 text-xs text-white"
                  />
                  <select
                    value={item.status}
                    onChange={(e) => handleStatusSave(item, e.target.value as EnquiryStatus)}
                    className="px-3.5 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs font-medium text-white"
                  >
                    {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm bg-[#231815] border border-white/15 rounded-2xl p-6 text-center">
            <Trash2 className="w-9 h-9 text-rose-400 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-white mb-2">Delete enquiry?</h3>
            <p className="text-sm text-[#C9BEB3] mb-6">Remove enquiry from {confirmDelete.fullName}?</p>
            <div className="flex justify-center gap-3">
              <button type="button" onClick={() => setConfirmDelete(null)} className="px-5 py-2 rounded-full border border-white/15 text-sm text-white cursor-pointer">Cancel</button>
              <button type="button" onClick={handleDelete} className="px-5 py-2 rounded-full bg-rose-600 text-sm font-semibold text-white cursor-pointer">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function BookingsManager({
  bookings,
  onRefresh,
  onNotify,
}: {
  bookings: BookingRequestRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<BookingRequestRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchStatus = statusFilter === 'All' || b.status === statusFilter;
      const matchSearch =
        !q ||
        b.reference.toLowerCase().includes(q) ||
        b.fullName.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.roomType.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [bookings, search, statusFilter]);

  const handleStatusChange = async (booking: BookingRequestRecord, status: BookingStatus) => {
    try {
      await updateBookingStatus(booking, status, notesDraft[booking.id] ?? booking.adminNotes ?? '');
      await onRefresh();
      onNotify('success', `Booking ${booking.reference} updated to ${status}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update booking.');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteBookingRequest(confirmDelete.id);
      await onRefresh();
      setConfirmDelete(null);
      onNotify('success', 'Booking request deleted.');
    } catch {
      onNotify('error', 'Could not delete booking request.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-white">Booking Requests</h2>
        <p className="text-sm text-[#C9BEB3]">
          Review pending requests. Approving a linked room automatically checks available bed inventory to prevent overbooking.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#C9BEB3] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by reference, name, phone..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#231815] border border-white/10 text-sm text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#231815] border border-white/10 text-sm text-white"
        >
          <option value="All">All Statuses</option>
          {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#231815] border border-white/10 rounded-2xl p-10 text-center text-[#C9BEB3] text-sm">
          No booking requests found yet.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <div key={b.id} className="bg-[#231815] border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#D8B98B]">{b.reference}</span>
                    <h3 className="text-base font-semibold text-white">{b.fullName}</h3>
                  </div>
                  <p className="text-xs text-[#C9BEB3] mt-1 tabular-nums">
                    {b.roomType} · {b.bedsRequired} bed{b.bedsRequired > 1 ? 's' : ''} · Move-in {b.moveInDate} · {b.duration}
                  </p>
                  <p className="text-xs text-[#C9BEB3] mt-0.5 tabular-nums">
                    {b.phone}{b.email ? ` · ${b.email}` : ''} · Requested {formatTimestamp(b.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a href={`tel:${b.phone}`} aria-label={`Call ${b.fullName}`} className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white">
                    <Phone className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(b)}
                    aria-label={`Delete booking ${b.reference}`}
                    className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {b.message && (
                <p className="text-sm text-[#EFE6DB] bg-[#140E0C]/70 rounded-xl p-3.5">{b.message}</p>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Private admin note..."
                  value={notesDraft[b.id] ?? b.adminNotes ?? ''}
                  onChange={(e) => setNotesDraft((prev) => ({ ...prev, [b.id]: e.target.value }))}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-[#140E0C] border border-white/10 text-xs text-white"
                />
                <select
                  value={b.status}
                  onChange={(e) => handleStatusChange(b, e.target.value as BookingStatus)}
                  className="px-3.5 py-2 rounded-xl bg-[#140E0C] border border-white/12 text-xs font-medium text-white"
                >
                  {BOOKING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm bg-[#231815] border border-white/15 rounded-2xl p-6 text-center">
            <Trash2 className="w-9 h-9 text-rose-400 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-white mb-2">Delete booking request?</h3>
            <p className="text-sm text-[#C9BEB3] mb-6">Remove {confirmDelete.reference} permanently?</p>
            <div className="flex justify-center gap-3">
              <button type="button" onClick={() => setConfirmDelete(null)} className="px-5 py-2 rounded-full border border-white/15 text-sm text-white cursor-pointer">Cancel</button>
              <button type="button" onClick={handleDelete} className="px-5 py-2 rounded-full bg-rose-600 text-sm font-semibold text-white cursor-pointer">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

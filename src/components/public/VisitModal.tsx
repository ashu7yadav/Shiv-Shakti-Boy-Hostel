import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck, CheckCircle2, Clock, Users, X } from 'lucide-react';
import { submitVisitRequest } from '../../lib/hostelService';
import { RoomRecord } from '../../types/hostel';
import { VISIT_TIME_SLOTS, validateVisitInput } from '../../utils/validation';

export function VisitModal({
  isOpen,
  rooms,
  onClose,
  onNotify,
}: {
  isOpen: boolean;
  rooms: RoomRecord[];
  onClose: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [timeSlot, setTimeSlot] = useState<string>(VISIT_TIME_SLOTS[0]);
  const [roomInterest, setRoomInterest] = useState('Any Room');
  const [visitorsCount, setVisitorsCount] = useState(1);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmationRef, setConfirmationRef] = useState('');

  const handleClose = () => {
    setConfirmationRef('');
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateVisitInput({
      fullName,
      phone,
      email,
      visitDate,
      timeSlot,
      visitorsCount,
      notes,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await submitVisitRequest({
        fullName,
        phone,
        email,
        visitDate,
        timeSlot,
        roomInterest,
        visitorsCount,
        notes,
      });
      setConfirmationRef(result.reference);
      setFullName('');
      setPhone('');
      setEmail('');
      setVisitDate('');
      setNotes('');
      onNotify('success', `Visit scheduled! Confirmation ID: ${result.reference}`);
    } catch {
      onNotify('error', 'Could not schedule visit right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="visit-modal-title"
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#231815] border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close visit scheduler"
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            {confirmationRef ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-4" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-bold text-white mb-2">
                  Hostel Visit Requested!
                </h3>
                <p className="text-sm text-[#C9BEB3] mb-5">
                  Save your visit reference below. Our hostel manager will confirm your tour slot shortly.
                </p>
                <div className="inline-block px-6 py-3 rounded-2xl bg-[#140E0C] border border-[#D8B98B]/40 font-mono text-lg font-bold text-[#D8B98B] mb-6">
                  {confirmationRef}
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-7 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="pr-8">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D8B98B] mb-1">
                    <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    In-Person Tour
                  </span>
                  <h3 id="visit-modal-title" className="font-serif text-2xl sm:text-3xl font-bold text-white">
                    Schedule a Hostel Visit
                  </h3>
                  <p className="text-xs sm:text-sm text-[#C9BEB3] mt-1">
                    Pick a preferred date and time to inspect rooms, dining hall, and facilities with family or friends.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#EFE6DB] mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Student or parent name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                    />
                    {errors.fullName && <p className="text-xs text-rose-400 mt-1">{errors.fullName}</p>}
                  </div>
                  <div>
                    <label className="block text-xs text-[#EFE6DB] mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                    />
                    {errors.phone && <p className="text-xs text-rose-400 mt-1">{errors.phone}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#EFE6DB] mb-1">Preferred Visit Date *</label>
                    <input
                      type="date"
                      value={visitDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A] [color-scheme:dark]"
                    />
                    {errors.visitDate && <p className="text-xs text-rose-400 mt-1">{errors.visitDate}</p>}
                  </div>
                  <div>
                    <label className="block text-xs text-[#EFE6DB] mb-1">Room Interest</label>
                    <select
                      value={roomInterest}
                      onChange={(e) => setRoomInterest(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                    >
                      <option value="Any Room">Show All Room Types</option>
                      {rooms.map((r) => (
                        <option key={r.id} value={r.roomType}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <span className="flex items-center gap-1.5 text-xs text-[#EFE6DB] mb-2">
                    <Clock className="w-3.5 h-3.5 text-[#D8B98B]" aria-hidden="true" />
                    Preferred Time Slot *
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {VISIT_TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTimeSlot(slot)}
                        className={`px-3 py-2 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                          timeSlot === slot
                            ? 'bg-[#B8512A] border-[#B8512A] text-white'
                            : 'bg-[#140E0C] border-white/12 text-[#C9BEB3] hover:text-white'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#EFE6DB] mb-1">Email (optional)</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                    />
                    {errors.email && <p className="text-xs text-rose-400 mt-1">{errors.email}</p>}
                  </div>
                  <div>
                    <label className="flex items-center gap-1 text-xs text-[#EFE6DB] mb-1">
                      <Users className="w-3.5 h-3.5 text-[#D8B98B]" aria-hidden="true" />
                      Visitors Count
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={visitorsCount}
                      onChange={(e) => setVisitorsCount(Number(e.target.value) || 1)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white tabular-nums focus:outline-none focus:border-[#B8512A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#EFE6DB] mb-1">Notes (optional)</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any specific room or questions for your visit"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold glow-orange-btn cursor-pointer"
                >
                  {submitting ? 'Scheduling Visit...' : 'Confirm Visit Request'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

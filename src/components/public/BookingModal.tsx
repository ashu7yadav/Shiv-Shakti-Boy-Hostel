import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, X } from 'lucide-react';
import { submitBookingRequest } from '../../lib/hostelService';
import { RoomRecord } from '../../types/hostel';
import { validateBookingInput } from '../../utils/validation';

export function BookingModal({
  isOpen,
  initialRoom,
  rooms,
  onClose,
  onNotify,
}: {
  isOpen: boolean;
  initialRoom: RoomRecord | null;
  rooms: RoomRecord[];
  onClose: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roomId, setRoomId] = useState('');
  const [roomType, setRoomType] = useState('');
  const [bedsRequired, setBedsRequired] = useState(1);
  const [moveInDate, setMoveInDate] = useState('');
  const [duration, setDuration] = useState('6 months');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmationRef, setConfirmationRef] = useState('');

  useEffect(() => {
    if (isOpen) {
      setConfirmationRef('');
      setErrors({});
      if (initialRoom) {
        setRoomId(initialRoom.id);
        setRoomType(initialRoom.roomType);
      } else if (rooms[0]) {
        setRoomId(rooms[0].id);
        setRoomType(rooms[0].roomType);
      } else {
        setRoomId('');
        setRoomType('Single Sharing');
      }
    }
  }, [isOpen, initialRoom, rooms]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateBookingInput({
      fullName,
      phone,
      email,
      roomType,
      bedsRequired,
      moveInDate,
      duration,
      message,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await submitBookingRequest({
        fullName,
        phone,
        email,
        roomId,
        roomType,
        bedsRequired,
        moveInDate,
        duration,
        message,
      });
      setConfirmationRef(result.reference);
      setFullName('');
      setPhone('');
      setEmail('');
      setMessage('');
      onNotify('success', `Booking request ${result.reference} submitted!`);
    } catch {
      onNotify('error', 'Could not submit booking request right now. Please try again.');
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
          className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto bg-[#231815] border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking request form"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D8B98B] mb-2">
              Book Your Stay
            </p>
            <h2 id="booking-modal-title" className="font-serif text-2xl sm:text-3xl font-bold text-white mb-2">
              Request Room Availability
            </h2>

            {confirmationRef ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto mb-4" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-bold text-white mb-2">
                  Request Received
                </h3>
                <p className="text-sm text-[#C9BEB3] mb-4">
                  Your booking reference number is:
                </p>
                <div className="inline-block px-5 py-2.5 rounded-xl bg-[#140E0C] border border-[#D8B98B]/45 font-mono text-lg font-semibold text-[#D8B98B] tracking-wider mb-6">
                  {confirmationRef}
                </div>
                <p className="text-xs text-[#C9BEB3] max-w-sm mx-auto leading-relaxed mb-7">
                  Submitting a booking request does not guarantee a confirmed reservation. The hostel owner will contact you to confirm availability.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-7 py-3 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold cursor-pointer"
                >
                  Back to Website
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4 mt-5">
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#D8B98B]/10 border border-[#D8B98B]/25 text-xs text-[#E8C97E] leading-relaxed">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Submitting a booking request does not guarantee a confirmed reservation. The hostel owner will contact you to confirm availability.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bk-name" className="block text-xs text-[#EFE6DB] mb-1">
                      Full Name *
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                    />
                    {errors.fullName && <p className="text-xs text-rose-400 mt-1">{errors.fullName}</p>}
                  </div>

                  <div>
                    <label htmlFor="bk-phone" className="block text-xs text-[#EFE6DB] mb-1">
                      Mobile Number *
                    </label>
                    <input
                      id="bk-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter mobile number"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                    />
                    {errors.phone && <p className="text-xs text-rose-400 mt-1">{errors.phone}</p>}
                  </div>
                </div>

                <div>
                  <label htmlFor="bk-email" className="block text-xs text-[#EFE6DB] mb-1">
                    Email Address (optional)
                  </label>
                  <input
                    id="bk-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                  />
                  {errors.email && <p className="text-xs text-rose-400 mt-1">{errors.email}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bk-room" className="block text-xs text-[#EFE6DB] mb-1">
                      Preferred Room Type *
                    </label>
                    <select
                      id="bk-room"
                      value={roomType}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRoomType(val);
                        const found = rooms.find((r) => r.roomType === val);
                        setRoomId(found?.id || '');
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                    >
                      {rooms.map((r) => (
                        <option key={r.id} value={r.roomType}>
                          {r.title}
                        </option>
                      ))}
                      {rooms.length === 0 && (
                        <>
                          <option value="Single Sharing">Single Sharing</option>
                          <option value="Double Sharing">Double Sharing</option>
                          <option value="Triple Sharing">Triple Sharing</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="bk-beds" className="block text-xs text-[#EFE6DB] mb-1">
                      Beds Required *
                    </label>
                    <input
                      id="bk-beds"
                      type="number"
                      min={1}
                      max={10}
                      value={bedsRequired}
                      onChange={(e) => setBedsRequired(Number(e.target.value) || 1)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white tabular-nums focus:outline-none focus:border-[#B8512A]"
                    />
                    {errors.bedsRequired && (
                      <p className="text-xs text-rose-400 mt-1">{errors.bedsRequired}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bk-date" className="block text-xs text-[#EFE6DB] mb-1">
                      Expected Move-in Date *
                    </label>
                    <input
                      id="bk-date"
                      type="date"
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A] [color-scheme:dark]"
                    />
                    {errors.moveInDate && (
                      <p className="text-xs text-rose-400 mt-1">{errors.moveInDate}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="bk-duration" className="block text-xs text-[#EFE6DB] mb-1">
                      Duration of Stay
                    </label>
                    <select
                      id="bk-duration"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A]"
                    >
                      <option value="1-3 months">1–3 months</option>
                      <option value="6 months">6 months</option>
                      <option value="1 year">1 year</option>
                      <option value="Long term">Long term / Flexible</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="bk-msg" className="block text-xs text-[#EFE6DB] mb-1">
                    Additional Notes (optional)
                  </label>
                  <textarea
                    id="bk-msg"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Any special requirements or questions?"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold glow-orange-btn transition-all cursor-pointer"
                >
                  {submitting ? 'Submitting Request...' : 'Submit Booking Request'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

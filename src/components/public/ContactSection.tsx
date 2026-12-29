import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  GraduationCap,
  HeartPulse,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShoppingBag,
  TrainFront,
} from 'lucide-react';
import { submitEnquiry } from '../../lib/hostelService';
import { LandmarkCategory, LandmarkRecord, RoomRecord, SiteSettingsRecord } from '../../types/hostel';
import { getGoogleMapsEmbedSrc, isSafeMediaUrl } from '../../utils/media';
import { buildWhatsAppHref, validateEnquiryInput } from '../../utils/validation';

const LANDMARK_ICONS: Record<LandmarkCategory, typeof MapPin> = {
  College: GraduationCap,
  Coaching: Building2,
  Transit: TrainFront,
  Hospital: HeartPulse,
  Market: ShoppingBag,
  Other: MapPin,
};

export function ContactSection({
  settings,
  rooms,
  landmarks,
  preferredRoom,
  onScheduleVisit,
  onNotify,
}: {
  settings: SiteSettingsRecord;
  rooms: RoomRecord[];
  landmarks: LandmarkRecord[];
  preferredRoom: string;
  onScheduleVisit: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roomPreference, setRoomPreference] = useState(preferredRoom || '');
  const [moveInDate, setMoveInDate] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [lastSubmitAt, setLastSubmitAt] = useState(0);

  useEffect(() => {
    if (preferredRoom) {
      setRoomPreference(preferredRoom);
    }
  }, [preferredRoom]);

  const whatsAppHref = buildWhatsAppHref(settings.whatsapp);
  const mapEmbedSrc = getGoogleMapsEmbedSrc(settings.googleMapsEmbedUrl, settings.address);
  const directionsHref =
    settings.googleMapsUrl &&
    isSafeMediaUrl(settings.googleMapsUrl) &&
    !settings.googleMapsUrl.includes('Jaipur+Rajasthan+302017')
      ? settings.googleMapsUrl
      : 'https://maps.app.goo.gl/JpxzWudy8zvyG9jf7';

  const isSampleContact =
    settings.email?.trim() === 'shivshakti@example.com' &&
    settings.phone?.trim() === '+91 98765 43210';

  const cleanTelHref = settings.phone?.trim()
    ? `tel:${settings.phone.replace(/[^0-9+]/g, '')}`
    : '';

  const phoneDisplay =
    settings.phone?.includes('70520') && !settings.phone?.includes('88584')
      ? `${settings.phone} / +91 88584 94629`
      : settings.phone?.trim() || '';

  const contactCards = [
    {
      label: 'Phone Number',
      value: phoneDisplay,
      href: cleanTelHref,
      icon: Phone,
    },
    {
      label: 'WhatsApp',
      value: settings.whatsapp?.trim() || '',
      href: whatsAppHref || '',
      external: true,
      icon: MessageCircle,
    },
    {
      label: 'Email Address',
      value: settings.email?.trim() || '',
      href: settings.email?.trim() ? `mailto:${settings.email.trim()}` : '',
      icon: Mail,
    },
    {
      label: 'Hostel Address',
      value: settings.address?.trim() || '',
      href: directionsHref,
      external: true,
      icon: MapPin,
    },
    {
      label: 'Visiting Hours',
      value: settings.visitingHours?.trim() || '',
      href: '',
      icon: Clock,
    },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittedSuccess(false);

    if (Date.now() - lastSubmitAt < 5000) {
      onNotify('error', 'Your enquiry was just sent. Please wait a few seconds before submitting again.');
      return;
    }

    const validationErrors = validateEnquiryInput({
      fullName,
      phone,
      email,
      roomPreference,
      moveInDate,
      message,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await submitEnquiry({
        fullName,
        phone,
        email,
        roomPreference: roomPreference || 'Any Room',
        moveInDate,
        message,
      });
      setLastSubmitAt(Date.now());
      setSubmittedSuccess(true);
      setFullName('');
      setPhone('');
      setEmail('');
      setMoveInDate('');
      setMessage('');
      setErrors({});
      onNotify('success', 'Thank you! Your enquiry has been sent to Shiv Shakti Boys Hostel.');
    } catch {
      onNotify('error', 'Could not send enquiry right now. Please try again shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="bg-[#140E0C] py-20 sm:py-24 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white mb-4">
            Let&apos;s Find Your{' '}
            <span className="text-[#DE7E52]">Perfect Stay</span>
          </h2>
          <p className="text-sm sm:text-base text-[#C9BEB3] max-w-xl mx-auto mb-5">
            Have questions about rooms, facilities, or availability? Get in touch or book an in-person tour.
          </p>
          <button
            type="button"
            onClick={onScheduleVisit}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[#D8B98B]/45 bg-[#D8B98B]/10 hover:bg-[#D8B98B]/20 text-[#D8B98B] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <Calendar className="w-4 h-4" aria-hidden="true" />
            Schedule a Hostel Visit
          </button>
        </div>

        {/* 5 Configurable Contact Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-10">
          {contactCards.map((card) => {
            const Icon = card.icon;
            const inner = (
              <>
                <Icon className="w-4 h-4 text-[#D8B98B] mb-3 shrink-0" aria-hidden="true" />
                <span className="block text-xs font-semibold text-white mb-1">{card.label}</span>
                <span className="block text-xs text-[#C9BEB3] break-words leading-relaxed">
                  {card.value || 'Coming soon'}
                </span>
              </>
            );

            if (card.href && card.value) {
              return (
                <a
                  key={card.label}
                  href={card.href}
                  target={card.external ? '_blank' : undefined}
                  rel={card.external ? 'noopener noreferrer' : undefined}
                  className="bg-[#231815] border border-white/8 hover:border-[#B8512A]/40 rounded-2xl p-5 transition-colors block"
                >
                  {inner}
                </a>
              );
            }

            return (
              <div
                key={card.label}
                className="bg-[#231815] border border-white/8 rounded-2xl p-5"
              >
                {inner}
              </div>
            );
          })}
        </div>

        {isSampleContact && (
          <p className="text-center text-xs text-[#D8B98B]/80 -mt-6 mb-8">
            Sample contact details shown — update with your real details anytime in Admin &rarr; Contact Details.
          </p>
        )}

        {/* Enquiry Form + Map Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-stretch">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-[#231815] border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-col gap-4"
          >
            {submittedSuccess && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Enquiry received! Our hostel team will contact you soon regarding availability and details.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="enq-name" className="sr-only">
                  Full Name
                </label>
                <input
                  id="enq-name"
                  type="text"
                  placeholder="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white placeholder-[#C9BEB3]/70 focus:outline-none focus:border-[#B8512A]"
                />
                {errors.fullName && (
                  <p className="text-xs text-rose-400 mt-1">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label htmlFor="enq-phone" className="sr-only">
                  Mobile Number
                </label>
                <input
                  id="enq-phone"
                  type="tel"
                  placeholder="Mobile Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white placeholder-[#C9BEB3]/70 focus:outline-none focus:border-[#B8512A]"
                />
                {errors.phone && (
                  <p className="text-xs text-rose-400 mt-1">{errors.phone}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="enq-email" className="sr-only">
                  Email (optional)
                </label>
                <input
                  id="enq-email"
                  type="email"
                  placeholder="Email (optional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white placeholder-[#C9BEB3]/70 focus:outline-none focus:border-[#B8512A]"
                />
                {errors.email && (
                  <p className="text-xs text-rose-400 mt-1">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="enq-room" className="sr-only">
                  Room Preference
                </label>
                <div className="relative">
                  <select
                    id="enq-room"
                    value={roomPreference}
                    onChange={(e) => setRoomPreference(e.target.value)}
                    className="appearance-none w-full pl-4 pr-10 py-3 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A] cursor-pointer"
                  >
                    <option value="">Room Preference</option>
                    {rooms.map((room) => (
                      <option key={room.id} value={room.roomType}>
                        {room.title}
                      </option>
                    ))}
                    <option value="Any Room">Not sure yet / Any room</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#C9BEB3] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="enq-date" className="block text-xs font-medium text-[#EFE6DB] mb-1.5">
                Expected move-in date
              </label>
              <input
                id="enq-date"
                type="date"
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white focus:outline-none focus:border-[#B8512A] [color-scheme:dark]"
              />
            </div>

            <div className="flex-1">
              <label htmlFor="enq-msg" className="sr-only">
                Message
              </label>
              <textarea
                id="enq-msg"
                rows={4}
                placeholder="Message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full h-full min-h-[110px] px-4 py-3 rounded-xl bg-[#140E0C] border border-white/12 text-sm text-white placeholder-[#C9BEB3]/70 focus:outline-none focus:border-[#B8512A] resize-none"
              />
              {errors.message && (
                <p className="text-xs text-rose-400 mt-1">{errors.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#B8512A] hover:bg-[#C96036] disabled:opacity-60 text-white text-sm font-semibold glow-orange-btn transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {submitting ? 'Sending Enquiry...' : 'Submit Enquiry'}
            </button>
          </form>

          {/* Map Card */}
          <div
            className={`bg-[#231815] rounded-3xl overflow-hidden flex flex-col min-h-[340px] ${
              mapEmbedSrc ? 'border border-white/10' : 'border border-dashed border-white/15'
            }`}
          >
            {mapEmbedSrc ? (
              <>
                <iframe
                  title="Shiv Shakti Boys Hostel Location"
                  src={mapEmbedSrc}
                  className="w-full flex-1 min-h-[300px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                {directionsHref && (
                  <div className="p-4 border-t border-white/10 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#C9BEB3] truncate">
                      {settings.address || 'Hostel Location'}
                    </span>
                    <a
                      href={directionsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DE7E52] hover:text-[#C96036] whitespace-nowrap shrink-0"
                    >
                      Open in Map
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <MapPin className="w-9 h-9 text-[#D8B98B]/55 mb-3" aria-hidden="true" />
                <p className="text-sm text-[#C9BEB3] max-w-xs">
                  Map will appear here once the location is added.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Nearby Landmarks & Distance Guide */}
        {landmarks && landmarks.length > 0 && (
          <div className="mt-12 bg-[#231815] border border-white/10 rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D8B98B] mb-1">
                  Location Advantage
                </p>
                <h3 className="font-serif text-2xl font-bold text-white">
                  Nearby Landmarks &amp; Distance Guide
                </h3>
              </div>
              <p className="text-xs text-[#C9BEB3]">
                Key colleges near Sitapur Road, Bakshi Ka Talab, Lucknow
              </p>
            </div>
            <div
              className={`grid grid-cols-1 gap-4 ${
                landmarks.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {landmarks.map((lm) => {
                const Icon = LANDMARK_ICONS[lm.category] || MapPin;
                return (
                  <div
                    key={lm.id}
                    className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#140E0C]/70 border border-white/8"
                  >
                    <span className="w-10 h-10 rounded-xl bg-[#B8512A]/15 border border-[#B8512A]/25 text-[#DE7E52] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white">{lm.name}</p>
                      <p className="text-xs text-[#C9BEB3]">
                        {lm.category}
                        {lm.distance ? (
                          <>
                            {' '}&middot; <span className="text-[#D8B98B]">{lm.distance}</span>
                          </>
                        ) : null}
                        {lm.commuteTime ? ` (${lm.commuteTime})` : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

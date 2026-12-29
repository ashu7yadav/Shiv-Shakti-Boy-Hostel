import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BedDouble, Check, ChevronDown, ChevronLeft, ChevronRight, Scale, Users, X } from 'lucide-react';
import { RoomRecord, SiteSettingsRecord } from '../../types/hostel';
import { formatRoomPrice } from '../../utils/validation';
import { SafeImage } from '../ui/SafeImage';

export function RoomsSection({
  rooms,
  settings,
  onEnquire,
  onBookRoom,
}: {
  rooms: RoomRecord[];
  settings: SiteSettingsRecord;
  onEnquire: (roomType: string) => void;
  onBookRoom: (room: RoomRecord) => void;
}) {
  const [selectedType, setSelectedType] = useState<string>('All Rooms');
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('All');
  const [detailRoom, setDetailRoom] = useState<RoomRecord | null>(null);
  const [detailImageIdx, setDetailImageIdx] = useState(0);
  const [showCompare, setShowCompare] = useState(true);

  const roomTypeTabs = useMemo(() => {
    const types = Array.from(new Set(rooms.map((r) => r.roomType)));
    return ['All Rooms', ...types];
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const matchType = selectedType === 'All Rooms' || r.roomType === selectedType;
      const matchAvail =
        availabilityFilter === 'All' || r.availability === availabilityFilter;
      return matchType && matchAvail;
    });
  }, [rooms, selectedType, availabilityFilter]);

  const openDetails = (room: RoomRecord) => {
    setDetailRoom(room);
    setDetailImageIdx(0);
  };

  return (
    <section id="rooms" className="bg-[#140E0C] py-20 sm:py-24 px-5 sm:px-8 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <span className="inline-block px-3.5 py-1 rounded-full border border-[#D8B98B]/35 bg-[#D8B98B]/10 text-[#D8B98B] text-[11px] font-semibold tracking-[0.16em] uppercase mb-4">
            Our Accommodation
          </span>
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white mb-4">
            Find Your Perfect Space
          </h2>
          <p className="text-sm sm:text-base text-[#C9BEB3] max-w-2xl mx-auto">
            Comfortable rooms designed to make your stay peaceful, convenient and enjoyable.
          </p>
          {settings.roomsDemoNote && (
            <p className="text-xs text-[#D8B98B]/90 mt-2">{settings.roomsDemoNote}</p>
          )}
        </div>

        {/* Interactive Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-12">
          <div
            role="tablist"
            aria-label="Filter rooms by sharing type"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            {roomTypeTabs.map((tab) => {
              const active = selectedType === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedType(tab)}
                  className={`px-5 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-[#B8512A] text-white glow-orange-btn'
                      : 'bg-[#231815] text-[#C9BEB3] border border-white/10 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <label className="sr-only" htmlFor="availability-filter">
            Filter by availability
          </label>
          <div className="relative">
            <select
              id="availability-filter"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="appearance-none pl-4 pr-10 py-2 rounded-full bg-[#231815] border border-white/10 text-xs sm:text-sm text-[#EFE6DB] focus:outline-none focus:border-[#B8512A] cursor-pointer"
            >
              <option value="All">Any Availability</option>
              <option value="Available">Available</option>
              <option value="Limited">Limited</option>
              <option value="Ask for availability">Ask for availability</option>
            </select>
            <ChevronDown className="w-4 h-4 text-[#C9BEB3] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          </div>
        </div>

        {/* Room Cards Grid */}
        {filteredRooms.length === 0 ? (
          <div className="text-center py-14 bg-[#231815] border border-white/10 rounded-2xl">
            <BedDouble className="w-10 h-10 text-[#D8B98B]/60 mx-auto mb-3" aria-hidden="true" />
            <p className="text-base font-medium text-white mb-1">No rooms match this filter</p>
            <p className="text-sm text-[#C9BEB3] mb-4">Try showing all room types or check back soon.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedType('All Rooms');
                setAvailabilityFilter('All');
              }}
              className="px-5 py-2 rounded-full bg-[#B8512A] text-white text-xs font-semibold cursor-pointer"
            >
              Show All Rooms
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredRooms.map((room) => {
              const realRoomPhoto =
                '/assets/aistudio/WhatsApp_Image_2026-12-29_at_6.39.06_PM_6e585990.jpeg';
              const rawCover = room.images?.[0];
              const isRealSingle =
                !rawCover ||
                rawCover === '/assets/hostel/room-single.png' ||
                rawCover === realRoomPhoto;
              const coverImage = isRealSingle ? realRoomPhoto : rawCover;
              const priceDisplay = formatRoomPrice(room.price, room.priceLabel);
              return (
                <motion.article
                  key={room.id}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col bg-[#231815] border border-[#D8B98B]/15 hover:border-[#DE7E52]/50 rounded-3xl overflow-hidden transition-colors"
                >
                  <div className="relative aspect-[16/9] bg-[#140E0C] overflow-hidden">
                    <SafeImage
                      src={coverImage}
                      alt={room.title}
                      className={`w-full h-full object-cover transition-all duration-500 ${
                        isRealSingle
                          ? 'object-[40%_45%] scale-[1.12] hover:scale-[1.17] brightness-[0.9] contrast-[1.06] sepia-[0.15] saturate-[0.92]'
                          : 'hover:scale-105 brightness-[0.92] contrast-[1.04] sepia-[0.1]'
                      }`}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#140E0C]/55 via-transparent to-[#140E0C]/15" />
                    <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-[#140E0C]/80 border border-[#D8B98B]/40 backdrop-blur-sm text-[11px] font-medium text-[#D8B98B]">
                      {room.availability}
                    </span>
                  </div>

                  <div className="flex-1 flex flex-col p-5">
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-white mb-1.5">
                      {room.title}
                    </h3>
                    <p className="text-sm text-[#C9BEB3] leading-relaxed mb-4 min-h-[2.5rem]">
                      {room.description}
                    </p>

                    <div className="flex items-end justify-between py-3.5 border-y border-white/8 mb-4">
                      <div>
                        <span className="block text-[11px] text-[#C9BEB3] mb-0.5">
                          Monthly rent
                        </span>
                        <span className="text-lg font-bold text-[#DE7E52] tabular-nums">
                          {priceDisplay}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                          <Users className="w-3.5 h-3.5 text-[#D8B98B]" aria-hidden="true" />
                          {room.capacity} {room.capacity === 1 ? 'person' : 'people'}
                        </span>
                        {room.totalBeds > 0 && (
                          <span className="block text-[11px] text-[#C9BEB3] mt-0.5 tabular-nums">
                            {room.availableBeds} of {room.totalBeds} beds free
                          </span>
                        )}
                      </div>
                    </div>

                    <ul className="grid grid-cols-2 gap-x-3 gap-y-2 mb-6 text-xs text-[#EFE6DB]">
                      {(room.facilities || []).slice(0, 4).map((fac) => (
                        <li key={fac} className="flex items-center gap-2 truncate">
                          <Check className="w-3.5 h-3.5 text-[#D8B98B] shrink-0" aria-hidden="true" />
                          <span className="truncate">{fac}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-auto grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => openDetails(room)}
                        className="py-2.5 px-3 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onEnquire(room.roomType)}
                        className="py-2.5 px-3 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-xs sm:text-sm font-semibold glow-orange-btn transition-all cursor-pointer whitespace-nowrap"
                      >
                        Enquire Now
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {/* Side-by-Side Room Comparison & Fee Breakdown */}
        {rooms.length >= 2 && (
          <div className="mt-14 bg-[#231815] border border-white/10 rounded-3xl overflow-hidden">
            <button
              type="button"
              aria-expanded={showCompare}
              onClick={() => setShowCompare((prev) => !prev)}
              className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.02] transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#D8B98B]/15 border border-[#D8B98B]/30 text-[#D8B98B] flex items-center justify-center shrink-0">
                  <Scale className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-white">
                    Compare Rooms &amp; Fee Breakdown
                  </h3>
                  <p className="text-xs text-[#C9BEB3]">
                    Side-by-side comparison of rent, deposit, meals, electricity, and occupancy.
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-[#D8B98B] shrink-0 transition-transform ${
                  showCompare ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence initial={false}>
              {showCompare && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden border-t border-white/8"
                >
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-sm">
                      <thead>
                        <tr className="border-b border-white/8 bg-[#140E0C]/50">
                          <th className="text-left px-6 py-4 text-xs font-semibold uppercase tracking-wider text-[#C9BEB3]">
                            Feature
                          </th>
                          {rooms.map((room) => (
                            <th
                              key={room.id}
                              className="text-left px-5 py-4 font-serif text-base font-bold text-white"
                            >
                              {room.title}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/6">
                        <tr>
                          <td className="px-6 py-3.5 text-xs text-[#C9BEB3]">Monthly Rent</td>
                          {rooms.map((r) => (
                            <td key={r.id} className="px-5 py-3.5 font-semibold text-[#DE7E52] tabular-nums">
                              {formatRoomPrice(r.price, r.priceLabel)}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 text-xs text-[#C9BEB3]">Security Deposit</td>
                          {rooms.map((r) => (
                            <td key={r.id} className="px-5 py-3.5 text-[#EFE6DB] tabular-nums">
                              {r.securityDeposit && r.securityDeposit > 0
                                ? `₹${r.securityDeposit.toLocaleString('en-IN')}`
                                : 'Confirm at visit'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 text-xs text-[#C9BEB3]">Meals (Mess)</td>
                          {rooms.map((r) => (
                            <td key={r.id} className="px-5 py-3.5 text-[#EFE6DB]">
                              {r.mealsIncluded === false ? 'Optional package' : 'Available / Included'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 text-xs text-[#C9BEB3]">Electricity</td>
                          {rooms.map((r) => (
                            <td key={r.id} className="px-5 py-3.5 text-[#EFE6DB]">
                              {r.electricityNote?.trim() || 'As per meter'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 text-xs text-[#C9BEB3]">Occupancy / Beds</td>
                          {rooms.map((r) => (
                            <td key={r.id} className="px-5 py-3.5 text-[#EFE6DB] tabular-nums">
                              {r.capacity} {r.capacity === 1 ? 'person' : 'people'}
                              {r.totalBeds > 0 && (
                                <span className="block text-[11px] text-[#D8B98B]">
                                  {r.availableBeds} of {r.totalBeds} beds free
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-6 py-3.5 text-xs text-[#C9BEB3]">Status</td>
                          {rooms.map((r) => (
                            <td key={r.id} className="px-5 py-3.5">
                              <span className="text-xs font-medium text-[#D8B98B]">
                                {r.availability}
                              </span>
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="px-6 py-4 text-xs text-[#C9BEB3]">Quick Action</td>
                          {rooms.map((r) => (
                            <td key={r.id} className="px-5 py-4">
                              <button
                                type="button"
                                onClick={() => onBookRoom(r)}
                                className="px-4 py-1.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Book Room
                              </button>
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Room Detail Modal */}
      <AnimatePresence>
        {detailRoom && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            onClick={() => setDetailRoom(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-detail-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#231815] border border-white/15 rounded-3xl shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setDetailRoom(null)}
                aria-label="Close room details"
                className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-[#140E0C]/85 border border-white/15 text-white hover:bg-[#B8512A] transition-colors flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="relative aspect-[16/9] bg-[#140E0C] overflow-hidden">
                {(() => {
                  const realRoomPhoto =
                    '/assets/aistudio/WhatsApp_Image_2026-12-29_at_6.39.06_PM_6e585990.jpeg';
                  const rawSrc = detailRoom.images?.[detailImageIdx];
                  const isReal =
                    !rawSrc ||
                    rawSrc === '/assets/hostel/room-single.png' ||
                    rawSrc === realRoomPhoto;
                  return (
                    <SafeImage
                      src={isReal ? realRoomPhoto : rawSrc}
                      alt={detailRoom.title}
                      className={`w-full h-full object-cover ${
                        isReal
                          ? 'object-[40%_45%] scale-[1.12] brightness-[0.9] contrast-[1.06] sepia-[0.15] saturate-[0.92]'
                          : 'brightness-[0.92] contrast-[1.04] sepia-[0.1]'
                      }`}
                    />
                  );
                })()}
                {detailRoom.images && detailRoom.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setDetailImageIdx(
                          (prev) => (prev - 1 + detailRoom.images.length) % detailRoom.images.length
                        )
                      }
                      aria-label="Previous room photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-[#B8512A] transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDetailImageIdx((prev) => (prev + 1) % detailRoom.images.length)
                      }
                      aria-label="Next room photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-[#B8512A] transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                  <div>
                    <p className="text-xs text-[#D8B98B] font-medium mb-1">
                      {detailRoom.roomType} · {detailRoom.availability}
                    </p>
                    <h3 id="room-detail-title" className="font-serif text-3xl font-bold text-white">
                      {detailRoom.title}
                    </h3>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-xs text-[#C9BEB3] block">Monthly Rent</span>
                    <span className="text-2xl font-bold text-[#DE7E52] tabular-nums">
                      {formatRoomPrice(detailRoom.price, detailRoom.priceLabel)}
                    </span>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-[#C9BEB3] leading-relaxed mb-6">
                  {detailRoom.description}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 px-5 rounded-2xl bg-[#140E0C]/70 border border-white/8 mb-6 text-sm">
                  <div>
                    <span className="text-xs text-[#C9BEB3] block">Capacity</span>
                    <span className="font-semibold text-white">
                      {detailRoom.capacity} {detailRoom.capacity === 1 ? 'person' : 'people'}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-[#C9BEB3] block">Status</span>
                    <span className="font-semibold text-[#D8B98B]">{detailRoom.availability}</span>
                  </div>
                  {detailRoom.totalBeds > 0 && (
                    <div>
                      <span className="text-xs text-[#C9BEB3] block">Available Beds</span>
                      <span className="font-semibold text-white tabular-nums">
                        {detailRoom.availableBeds} / {detailRoom.totalBeds}
                      </span>
                    </div>
                  )}
                </div>

                <h4 className="text-sm font-semibold text-white mb-3">Included Facilities</h4>
                <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-8">
                  {(detailRoom.facilities || []).map((fac) => (
                    <li key={fac} className="flex items-center gap-2 text-sm text-[#EFE6DB]">
                      <Check className="w-4 h-4 text-[#DE7E52] shrink-0" aria-hidden="true" />
                      <span>{fac}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const room = detailRoom;
                      setDetailRoom(null);
                      onBookRoom(room);
                    }}
                    className="flex-1 min-w-[180px] py-3 px-6 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn transition-all cursor-pointer"
                  >
                    Request Booking
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const roomType = detailRoom.roomType;
                      setDetailRoom(null);
                      onEnquire(roomType);
                    }}
                    className="py-3 px-6 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Send Enquiry
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="section-divider mt-24" />
    </section>
  );
}

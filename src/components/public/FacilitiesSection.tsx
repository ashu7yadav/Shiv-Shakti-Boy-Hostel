import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { FacilityRecord, SiteSettingsRecord } from '../../types/hostel';
import { HostelIcon } from '../ui/IconMap';
import { SafeImage } from '../ui/SafeImage';

export function FacilitiesSection({
  facilities,
  settings,
  onEnquire,
}: {
  facilities: FacilityRecord[];
  settings: SiteSettingsRecord;
  onEnquire: () => void;
}) {
  const spotlightChecklist =
    settings.facilitySpotlightList && settings.facilitySpotlightList.length > 0
      ? settings.facilitySpotlightList
      : ['Comfortable Living', 'Everyday Convenience', 'Student-Friendly Environment'];

  return (
    <section id="facilities" className="bg-[#140E0C] py-20 sm:py-24 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <span className="inline-block px-3.5 py-1 rounded-full border border-[#D8B98B]/35 bg-[#D8B98B]/10 text-[#D8B98B] text-[11px] font-semibold tracking-[0.16em] uppercase mb-4">
            Our Facilities
          </span>
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white mb-4">
            Everything You Need.{' '}
            <span className="text-[#DE7E52]">All in One Place.</span>
          </h2>
          <p className="text-sm sm:text-base text-[#C9BEB3] max-w-2xl mx-auto">
            We focus on providing a comfortable, convenient and welcoming living environment with essential facilities for everyday life.
          </p>
          {settings.facilitiesDemoNote && (
            <p className="text-xs text-[#D8B98B]/90 mt-2">{settings.facilitiesDemoNote}</p>
          )}
        </div>

        {/* Configurable Facilities Grid (5 cols desktop matching reference) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-12">
          {facilities.map((facility, idx) => (
            <motion.div
              key={facility.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.25) }}
              className="bg-[#231815] border border-white/8 hover:border-[#B8512A]/35 rounded-2xl p-5 flex flex-col transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-[#B8512A]/12 border border-[#B8512A]/25 flex items-center justify-center text-[#DE7E52] mb-4 shrink-0">
                <HostelIcon name={facility.icon} className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-white mb-1.5">{facility.title}</h3>
              <p className="text-xs text-[#C9BEB3] leading-relaxed">{facility.description}</p>
            </motion.div>
          ))}
        </div>

        {/* Comfort Meets Convenience Split Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden bg-[#231815] border border-white/10">
          <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[340px] bg-[#140E0C]">
            <SafeImage
              src={settings.facilitySpotlightImage || '/assets/hostel/common-lounge.png'}
              alt="Comfortable hostel lounge space"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-8 sm:p-12 flex flex-col justify-center">
            <h3 className="font-serif text-3xl font-bold text-white mb-4">
              {settings.facilitySpotlightHeading || 'Comfort Meets Convenience'}
            </h3>
            <p className="text-sm sm:text-base text-[#C9BEB3] leading-relaxed mb-6">
              {settings.facilitySpotlightBody ||
                'Enjoy a thoughtfully designed living environment where comfort and everyday convenience come together.'}
            </p>
            <ul className="space-y-2.5 mb-8">
              {spotlightChecklist.map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm font-medium text-white">
                  <Check className="w-4 h-4 text-[#DE7E52] shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div>
              <button
                type="button"
                onClick={onEnquire}
                className="px-7 py-3 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn transition-all cursor-pointer"
              >
                Enquire Now
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="section-divider mt-24" />
    </section>
  );
}

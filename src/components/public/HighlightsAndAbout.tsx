import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { HIGHLIGHT_CARDS, WHY_CHOOSE_ITEMS } from '../../data/defaults';
import { SiteSettingsRecord } from '../../types/hostel';
import { HostelIcon } from '../ui/IconMap';
import { SafeImage } from '../ui/SafeImage';

export function HighlightsAndAbout({
  settings,
  onExploreRooms,
}: {
  settings: SiteSettingsRecord;
  onExploreRooms: () => void;
}) {
  const checklist =
    settings.aboutChecklist && settings.aboutChecklist.length > 0
      ? settings.aboutChecklist
      : ['Comfortable Living', 'Student-Friendly Environment', 'Everyday Convenience'];

  return (
    <>
      {/* Section 2: Highlights */}
      <section
        id="highlights"
        className="relative bg-[#1C1411] py-20 sm:py-24 px-5 sm:px-8 border-t border-white/5"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[11px] font-semibold tracking-[0.28em] text-[#D8B98B] uppercase mb-3">
              {settings.tagline || 'STAY • STUDY • GROW'}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-white">
              Everything You Need for Comfortable Living
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HIGHLIGHT_CARDS.map((card, index) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: index * 0.06 }}
                className="group relative rounded-2xl overflow-hidden bg-[#231815] border border-[#D8B98B]/15 hover:border-[#DE7E52]/55 transition-all aspect-[4/3]"
              >
                <SafeImage
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover object-[40%_45%] scale-[1.12] group-hover:scale-[1.17] brightness-[0.88] contrast-[1.06] sepia-[0.16] saturate-[0.9] group-hover:brightness-[0.96] transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#140E0C]/95 via-[#140E0C]/42 to-[#140E0C]/14" />
                <div className="absolute bottom-0 inset-x-0 p-5 flex flex-col items-center text-center">
                  <div className="w-9 h-9 rounded-lg bg-[#231815]/80 backdrop-blur-sm border border-[#D8B98B]/35 flex items-center justify-center text-[#D8B98B] mb-2.5 group-hover:border-[#DE7E52]/60 group-hover:text-[#DE7E52] transition-colors">
                    <HostelIcon name={card.icon} className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#F7F2EC] tracking-wide">{card.title}</h3>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="section-divider mt-20" />
      </section>

      {/* Section 3: About Us */}
      <section id="about" className="bg-[#140E0C] py-20 sm:py-24 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Collage */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6 relative pb-12"
          >
            <div className="rounded-3xl overflow-hidden border border-[#B8512A]/25 bg-[#231815] aspect-[4/3]">
              <SafeImage
                src={settings.aboutImageMain || '/assets/hostel/common-lounge.png'}
                alt="Shiv Shakti common lounge"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 -mt-12 mx-4 sm:mx-8 relative z-10">
              <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#231815] shadow-2xl aspect-[4/3]">
                <SafeImage
                  src={settings.aboutImageInset1 || '/assets/hostel/room-single.png'}
                  alt="Comfortable bedroom space"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#231815] shadow-2xl aspect-[4/3]">
                <SafeImage
                  src={settings.aboutImageInset2 || '/assets/hostel/study-desk.png'}
                  alt="Focused student study area"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </motion.div>

          {/* Right Narrative */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <span className="inline-block px-3.5 py-1 rounded-full border border-[#D8B98B]/35 bg-[#D8B98B]/10 text-[#D8B98B] text-[11px] font-semibold tracking-[0.16em] uppercase mb-5">
              {settings.aboutBadge || 'ABOUT SHIV SHAKTI'}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.12] text-white mb-6">
              <span className="block">
                {settings.aboutHeading || 'More Than Just a Hostel.'}
              </span>
              <span className="text-[#DE7E52]">
                {settings.aboutHeadingAccent || 'A Place to Call Home.'}
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#C9BEB3] leading-relaxed mb-4">
              {settings.aboutParagraph1}
            </p>
            {settings.aboutParagraph2 && (
              <p className="text-sm sm:text-base text-[#C9BEB3] leading-relaxed mb-7">
                {settings.aboutParagraph2}
              </p>
            )}

            <ul className="space-y-3 mb-8">
              {checklist.map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm font-medium text-white">
                  <Check className="w-4 h-4 text-[#DE7E52] shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onExploreRooms}
              className="px-7 py-3 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-xs sm:text-sm font-semibold uppercase tracking-wider glow-orange-btn transition-all cursor-pointer"
            >
              Explore Our Rooms
            </button>
          </motion.div>
        </div>

        <div className="section-divider my-20" />

        {/* Why Choose Shiv Shakti? */}
        <div className="max-w-7xl mx-auto">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white text-center mb-10">
            Why Choose Shiv Shakti?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WHY_CHOOSE_ITEMS.map((item, idx) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                className="bg-[#231815] border border-white/8 hover:border-[#D8B98B]/35 rounded-2xl p-6 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#B8512A]/12 border border-[#B8512A]/25 flex items-center justify-center text-[#DE7E52] mb-4">
                  <HostelIcon name={item.icon} className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{item.title}</h3>
                <p className="text-xs sm:text-sm text-[#C9BEB3] leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

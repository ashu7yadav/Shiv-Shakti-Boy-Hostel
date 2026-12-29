import { motion } from 'framer-motion';
import { ArrowDown, BedDouble, ShieldCheck, Utensils, Wifi } from 'lucide-react';
import { SiteSettingsRecord } from '../../types/hostel';
import { SafeImage } from '../ui/SafeImage';

export function HeroSection({
  settings,
  onExploreRooms,
  onContactUs,
}: {
  settings: SiteSettingsRecord;
  onExploreRooms: () => void;
  onContactUs: () => void;
}) {
  const realBuildingPhoto = '/assets/aistudio/1798548185758_bc00042d.png';
  const heroSrc =
    !settings.heroImageUrl || settings.heroImageUrl === '/assets/hostel/hero-backdrop.png'
      ? realBuildingPhoto
      : settings.heroImageUrl;

  return (
    <section
      id="home"
      className="relative min-h-[100svh] w-full flex flex-col justify-between overflow-hidden bg-[#140E0C] pt-24 pb-10"
    >
      {/* Real Building Exterior Backdrop & Warm Architectural Scrims */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        <div className="absolute inset-0 lg:left-[8%]">
          <SafeImage
            src={heroSrc}
            alt="Shiv Shakti Boys Hostel curved four-story building exterior"
            loading="eager"
            className="w-full h-full object-cover object-[56%_52%] scale-[1.04]"
          />
        </div>
        <div className="absolute inset-0 bg-[#140E0C]/45 lg:bg-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#140E0C] via-[#140E0C]/78 to-[#140E0C]/6" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#140E0C] via-[#140E0C]/10 to-[#140E0C]/58" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-8 flex-1 flex items-center py-6 sm:py-10">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center text-[#D8B98B] text-[11px] font-semibold tracking-[0.2em] uppercase mb-5"
          >
            {settings.heroBadge || 'PREMIUM BOYS HOSTEL & PG'}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08 }}
            className="font-serif text-[clamp(2.45rem,4.9vw,4.15rem)] font-bold leading-[1.07] tracking-tight text-[#F7F2EC] mb-5"
          >
            <span className="block">{settings.heroHeadingLine1}</span>
            {settings.heroHeadingLine2 && (
              <span className="block">{settings.heroHeadingLine2}</span>
            )}
            <span className="block">
              {settings.heroHeadingPrefix3 ? `${settings.heroHeadingPrefix3} ` : ''}
              <span className="text-[#DE7E52] hero-text-glow">
                {settings.heroHeadingAccent || 'Second Home.'}
              </span>
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="text-base sm:text-lg text-[#EFE6DB] leading-relaxed max-w-lg mb-8 drop-shadow-sm"
          >
            {settings.heroSubtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="flex flex-wrap items-center gap-4 mb-9"
          >
            <button
              type="button"
              onClick={onExploreRooms}
              className="px-7 py-3.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn transition-all cursor-pointer whitespace-nowrap"
            >
              Explore Rooms
            </button>
            <button
              type="button"
              onClick={onContactUs}
              className="px-7 py-3.5 rounded-full border border-[#F7F2EC]/35 bg-[#140E0C]/60 hover:bg-[#231815]/85 text-[#F7F2EC] text-sm font-semibold backdrop-blur-sm transition-all cursor-pointer whitespace-nowrap"
            >
              Contact Us
            </button>
          </motion.div>

          {/* Subtle Inline Feature Markers */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.34 }}
            className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs sm:text-sm text-[#EFE6DB]"
          >
            <span className="inline-flex items-center gap-2">
              <BedDouble className="w-4 h-4 text-[#D8B98B]" aria-hidden="true" />
              Comfortable Rooms
            </span>
            <span className="inline-flex items-center gap-2">
              <Wifi className="w-4 h-4 text-[#D8B98B]" aria-hidden="true" />
              High-Speed Wi-Fi
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D8B98B]" aria-hidden="true" />
              Safe Environment
            </span>
            <span className="inline-flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#D8B98B]" aria-hidden="true" />
              Food Facilities
            </span>
          </motion.div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="relative z-10 flex flex-col items-center gap-2.5 pt-4">
        <span className="text-[10px] tracking-[0.26em] text-[#C9BEB3] uppercase">
          Scroll to Explore
        </span>
        <button
          type="button"
          onClick={() => {
            const next = document.getElementById('highlights');
            if (next) next.scrollIntoView({ behavior: 'smooth' });
          }}
          aria-label="Scroll to hostel highlights"
          className="w-9 h-9 rounded-full border border-[#D8B98B]/45 bg-[#140E0C]/45 flex items-center justify-center text-[#D8B98B] hover:bg-[#D8B98B]/15 transition-colors cursor-pointer"
        >
          <ArrowDown className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

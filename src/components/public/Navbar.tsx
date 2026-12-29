import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { SiteSettingsRecord } from '../../types/hostel';
import { SafeImage } from '../ui/SafeImage';

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'mess-menu', label: 'Mess Menu' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar({
  settings,
  onBookStay,
  onOpenResidentPortal,
}: {
  settings: SiteSettingsRecord;
  onBookStay: () => void;
  onOpenResidentPortal: () => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 36);
      const scrollPos = window.scrollY + 140;
      let current = 'home';
      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.id);
        if (el && el.offsetTop <= scrollPos) {
          current = link.id;
        }
      }
      setActiveId(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#140E0C]/92 backdrop-blur-md border-b border-white/8 py-2.5'
          : 'bg-gradient-to-b from-[#140E0C]/85 to-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-6">
        {/* Brand Zone */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home');
          }}
          className="flex items-center gap-3 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8512A] rounded-lg"
          aria-label={settings.websiteTitle}
        >
          <SafeImage
            src={settings.logoUrl}
            alt={`${settings.websiteTitle} logo`}
            loading="eager"
            className="h-10 sm:h-11 w-auto object-contain rounded-md"
          />
          <span className="font-serif text-sm sm:text-base font-bold tracking-wide text-white whitespace-nowrap shrink-0 uppercase">
            SHIV SHAKTI
          </span>
        </a>

        {/* Desktop Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.id);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-white' : 'text-[#C9BEB3] hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#B8512A] rounded-full"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Primary Action + Mobile Hamburger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenResidentPortal}
            className="hidden xl:inline-flex items-center justify-center px-4 py-2 rounded-full border border-white/15 hover:border-[#D8B98B]/50 text-[#EFE6DB] hover:text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Resident Portal
          </button>

          <button
            type="button"
            onClick={onBookStay}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-xs font-semibold uppercase tracking-wider glow-orange-btn transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B98B]"
          >
            Book Your Stay
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/15 text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden bg-[#140E0C]/98 backdrop-blur-xl border-b border-white/10 overflow-hidden"
          >
            <nav aria-label="Mobile navigation" className="px-6 py-5 flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(link.id);
                  }}
                  className={`py-3 px-3 rounded-lg text-sm font-medium transition-colors ${
                    activeId === link.id
                      ? 'bg-[#B8512A]/15 text-[#DE7E52]'
                      : 'text-[#C9BEB3] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenResidentPortal();
                }}
                className="mt-2 py-2.5 px-3 rounded-lg border border-white/12 text-sm font-medium text-[#D8B98B] text-left cursor-pointer"
              >
                Resident Portal
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onBookStay();
                }}
                className="mt-2 w-full py-3 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold uppercase tracking-wide glow-orange-btn transition-colors cursor-pointer"
              >
                Book Your Stay
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

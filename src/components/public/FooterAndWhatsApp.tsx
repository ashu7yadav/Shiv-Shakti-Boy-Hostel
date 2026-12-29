import { MessageCircle } from 'lucide-react';
import { SiteSettingsRecord } from '../../types/hostel';
import { buildWhatsAppHref } from '../../utils/validation';
import { SafeImage } from '../ui/SafeImage';

export function Footer({
  settings,
  onOpenAdmin,
  onOpenResidentPortal,
}: {
  settings: SiteSettingsRecord;
  onOpenAdmin: () => void;
  onOpenResidentPortal: () => void;
}) {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#1C1411] border-t border-white/8 pt-14 pb-10 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-end justify-between gap-10">
        <div className="max-w-sm">
          <div className="inline-flex p-1.5 rounded-2xl bg-[#140E0C] border border-[#D8B98B]/20 mb-4">
            <SafeImage
              src={settings.logoUrl}
              alt={settings.websiteTitle}
              className="h-32 sm:h-36 w-auto object-contain rounded-xl"
            />
          </div>
          <p className="text-sm text-[#C9BEB3] mb-3">
            Premium boys hostel &amp; PG.
          </p>
          <p className="text-xs text-[#C9BEB3]/75">
            &copy; {new Date().getFullYear()} {settings.websiteTitle}
          </p>
        </div>

        <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-sm md:mr-auto md:ml-14">
          <button
            type="button"
            onClick={() => scrollTo('rooms')}
            className="text-left text-[#C9BEB3] hover:text-white transition-colors cursor-pointer"
          >
            Rooms &amp; Compare
          </button>
          <button
            type="button"
            onClick={() => scrollTo('mess-menu')}
            className="text-left text-[#C9BEB3] hover:text-white transition-colors cursor-pointer"
          >
            Mess Menu
          </button>
          <button
            type="button"
            onClick={() => scrollTo('facilities')}
            className="text-left text-[#C9BEB3] hover:text-white transition-colors cursor-pointer"
          >
            Facilities
          </button>
          <button
            type="button"
            onClick={() => scrollTo('reviews')}
            className="text-left text-[#C9BEB3] hover:text-white transition-colors cursor-pointer"
          >
            Reviews
          </button>
          <button
            type="button"
            onClick={() => scrollTo('gallery')}
            className="text-left text-[#C9BEB3] hover:text-white transition-colors cursor-pointer"
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => scrollTo('faq')}
            className="text-left text-[#C9BEB3] hover:text-white transition-colors cursor-pointer"
          >
            Rules &amp; FAQs
          </button>
          <button
            type="button"
            onClick={() => scrollTo('contact')}
            className="text-left text-[#C9BEB3] hover:text-white transition-colors cursor-pointer"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={onOpenResidentPortal}
            className="text-left text-[#DE7E52] hover:text-[#C96036] font-medium transition-colors cursor-pointer"
          >
            Resident Portal
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="text-left text-[#D8B98B] hover:text-[#DE7E52] font-medium transition-colors cursor-pointer"
          >
            Admin Login
          </button>
        </nav>

        {(settings.instagramUrl || settings.facebookUrl || settings.youtubeUrl) && (
          <div className="flex items-center gap-4 text-xs text-[#C9BEB3] pr-16 md:pr-16">
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#DE7E52] transition-colors"
              >
                Instagram
              </a>
            )}
            {settings.facebookUrl && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#DE7E52] transition-colors"
              >
                Facebook
              </a>
            )}
            {settings.youtubeUrl && (
              <a
                href={settings.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#DE7E52] transition-colors"
              >
                YouTube
              </a>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}

export function FloatingWhatsApp({ settings }: { settings: SiteSettingsRecord }) {
  const href = buildWhatsAppHref(settings.whatsapp);

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-6 right-5 z-40 w-13 h-13 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white flex items-center justify-center shadow-2xl transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <MessageCircle className="w-6 h-6" aria-hidden="true" />
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        const el = document.getElementById('contact');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }}
      aria-label="Contact hostel"
      className="fixed bottom-6 right-5 z-40 w-13 h-13 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white flex items-center justify-center glow-orange-btn transition-transform hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B98B]"
    >
      <MessageCircle className="w-6 h-6" aria-hidden="true" />
    </button>
  );
}

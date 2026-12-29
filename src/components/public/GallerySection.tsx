import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Film, Image as ImageIcon, Play, X } from 'lucide-react';
import { GALLERY_CATEGORIES } from '../../data/defaults';
import { GalleryItemRecord, SiteSettingsRecord } from '../../types/hostel';
import { getVideoEmbedInfo } from '../../utils/media';
import { SafeImage } from '../ui/SafeImage';

export function GallerySection({
  items,
  settings,
}: {
  items: GalleryItemRecord[];
  settings: SiteSettingsRecord;
}) {
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [activeItem, setActiveItem] = useState<GalleryItemRecord | null>(null);

  const hasVideos = useMemo(() => items.some((i) => i.mediaType === 'video'), [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchMedia = mediaFilter === 'all' || item.mediaType === mediaFilter;
      const matchCat = categoryFilter === 'All' || item.category === categoryFilter;
      return matchMedia && matchCat;
    });
  }, [items, mediaFilter, categoryFilter]);

  useEffect(() => {
    if (!activeItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveItem(null);
      } else if (e.key === 'ArrowRight' && filteredItems.length > 1) {
        const idx = filteredItems.findIndex((i) => i.id === activeItem.id);
        setActiveItem(filteredItems[(idx + 1) % filteredItems.length]);
      } else if (e.key === 'ArrowLeft' && filteredItems.length > 1) {
        const idx = filteredItems.findIndex((i) => i.id === activeItem.id);
        setActiveItem(filteredItems[(idx - 1 + filteredItems.length) % filteredItems.length]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeItem, filteredItems]);

  const activeVideoInfo = useMemo(() => {
    if (!activeItem || activeItem.mediaType !== 'video') return null;
    return getVideoEmbedInfo(activeItem.mediaUrl);
  }, [activeItem]);

  return (
    <section id="gallery" className="bg-[#140E0C] py-20 sm:py-24 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <span className="inline-block px-3.5 py-1 rounded-full border border-[#D8B98B]/35 bg-[#D8B98B]/10 text-[#D8B98B] text-[11px] font-semibold tracking-[0.16em] uppercase mb-4">
            Our Gallery
          </span>
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white mb-4">
            A Glimpse of Life at{' '}
            <span className="text-[#DE7E52]">Shiv Shakti</span>
          </h2>
          <p className="text-sm sm:text-base text-[#C9BEB3] max-w-xl mx-auto">
            Explore our rooms, facilities, and the environment we offer.
          </p>
          {settings.galleryDemoNote && (
            <p className="text-xs text-[#D8B98B]/90 mt-2">{settings.galleryDemoNote}</p>
          )}
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col items-center gap-4 mb-10">
          {hasVideos && (
            <div className="inline-flex items-center p-1 rounded-full bg-[#231815] border border-white/10">
              {(['all', 'image', 'video'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setMediaFilter(mode)}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mediaFilter === mode
                      ? 'bg-[#B8512A] text-white'
                      : 'text-[#C9BEB3] hover:text-white'
                  }`}
                >
                  {mode === 'image' && <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />}
                  {mode === 'video' && <Film className="w-3.5 h-3.5" aria-hidden="true" />}
                  {mode === 'all' ? 'All Media' : mode === 'image' ? 'Photos' : 'Videos'}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            {GALLERY_CATEGORIES.map((category) => {
              const active = categoryFilter === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setCategoryFilter(category)}
                  className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#B8512A] text-white glow-orange-btn'
                      : 'bg-[#231815] text-[#C9BEB3] border border-white/10 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Masonry-Style Media Grid */}
        {filteredItems.length === 0 ? (
          <div className="text-center py-14 bg-[#231815] border border-white/10 rounded-2xl">
            <ImageIcon className="w-10 h-10 text-[#D8B98B]/60 mx-auto mb-3" aria-hidden="true" />
            <p className="text-base font-medium text-white mb-1">No media in this category yet</p>
            <p className="text-sm text-[#C9BEB3] mb-4">
              The hostel admin can upload photos and videos anytime from the dashboard.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('All');
                setMediaFilter('all');
              }}
              className="px-5 py-2 rounded-full bg-[#B8512A] text-white text-xs font-semibold cursor-pointer"
            >
              Show All Media
            </button>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
            {filteredItems.map((item) => {
              const isVideo = item.mediaType === 'video';
              const embedInfo = isVideo ? getVideoEmbedInfo(item.mediaUrl) : null;
              const thumb =
                item.thumbnailUrl ||
                (isVideo ? embedInfo?.thumbnailUrl : item.mediaUrl) ||
                '/assets/hostel/common-lounge.png';
              const aspectClass = item.size === 'tall' ? 'aspect-[4/5]' : 'aspect-[4/3]';

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.35 }}
                  onClick={() => setActiveItem(item)}
                  className={`group relative block w-full break-inside-avoid rounded-2xl overflow-hidden bg-[#231815] border border-white/10 hover:border-[#B8512A]/50 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8512A] ${aspectClass}`}
                  aria-label={`Open ${isVideo ? 'video' : 'photo'}: ${item.title}`}
                >
                  <SafeImage
                    src={thumb}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#140E0C]/90 via-[#140E0C]/15 to-transparent" />

                  {isVideo && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="w-14 h-14 rounded-full bg-[#B8512A]/90 text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                        <Play className="w-6 h-6 ml-0.5 fill-white" aria-hidden="true" />
                      </span>
                    </div>
                  )}

                  <div className="absolute bottom-0 inset-x-0 p-4">
                    <span className="block text-[11px] font-medium text-[#D8B98B] mb-0.5">
                      {item.category}
                      {isVideo ? ' · Video' : ''}
                    </span>
                    <span className="block text-sm font-semibold text-white truncate">
                      {item.title}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox / Video Modal */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-black/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={() => setActiveItem(null)}
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
          >
            <button
              type="button"
              onClick={() => setActiveItem(null)}
              aria-label="Close media viewer"
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/10 hover:bg-[#B8512A] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            {filteredItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const idx = filteredItems.findIndex((i) => i.id === activeItem.id);
                    setActiveItem(filteredItems[(idx - 1 + filteredItems.length) % filteredItems.length]);
                  }}
                  aria-label="Previous media item"
                  className="hidden sm:flex absolute left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/10 hover:bg-[#B8512A] text-white items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const idx = filteredItems.findIndex((i) => i.id === activeItem.id);
                    setActiveItem(filteredItems[(idx + 1) % filteredItems.length]);
                  }}
                  aria-label="Next media item"
                  className="hidden sm:flex absolute right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/10 hover:bg-[#B8512A] text-white items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" aria-hidden="true" />
                </button>
              </>
            )}

            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl flex flex-col items-center"
            >
              <div className="w-full rounded-2xl overflow-hidden bg-[#140E0C] border border-white/15 shadow-2xl">
                {activeItem.mediaType === 'video' && activeVideoInfo ? (
                  activeVideoInfo.kind === 'youtube' || activeVideoInfo.kind === 'vimeo' ? (
                    <div className="aspect-video w-full">
                      <iframe
                        src={activeVideoInfo.embedUrl}
                        title={activeItem.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : activeVideoInfo.kind === 'direct' ? (
                    <video
                      src={activeVideoInfo.embedUrl}
                      poster={activeItem.thumbnailUrl || undefined}
                      controls
                      autoPlay
                      playsInline
                      className="w-full max-h-[70vh] bg-black"
                    />
                  ) : (
                    <div className="aspect-video flex items-center justify-center text-[#C9BEB3]">
                      Video link unavailable.
                    </div>
                  )
                ) : (
                  <SafeImage
                    src={activeItem.mediaUrl}
                    alt={activeItem.title}
                    className="w-full max-h-[72vh] object-contain mx-auto bg-[#140E0C]"
                  />
                )}
              </div>

              <div className="w-full mt-4 text-center px-2">
                <p className="text-xs font-medium text-[#D8B98B] mb-1">
                  {activeItem.category}
                  {activeItem.mediaType === 'video' ? ' · Video' : ' · Photo'}
                </p>
                <h3 className="font-serif text-xl font-bold text-white">{activeItem.title}</h3>
                {activeItem.description && (
                  <p className="text-sm text-[#C9BEB3] mt-1 max-w-2xl mx-auto">
                    {activeItem.description}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="section-divider mt-24" />
    </section>
  );
}

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Film, Play, X } from 'lucide-react';
import { GalleryItemRecord } from '../../types/hostel';
import { getVideoEmbedInfo } from '../../utils/media';
import { SafeImage } from '../ui/SafeImage';

export function VideoTourSection({
  items,
  onScheduleVisit,
}: {
  items: GalleryItemRecord[];
  onScheduleVisit: () => void;
}) {
  const videos = useMemo(() => items.filter((i) => i.mediaType === 'video'), [items]);
  const [selectedId, setSelectedId] = useState<string>(videos[0]?.id || '');
  const [playerOpen, setPlayerOpen] = useState(false);

  const featuredVideo = videos.find((v) => v.id === selectedId) || videos[0] || null;
  const videoInfo = featuredVideo ? getVideoEmbedInfo(featuredVideo.mediaUrl) : null;
  const backdropSrc =
    featuredVideo?.thumbnailUrl ||
    videoInfo?.thumbnailUrl ||
    '/assets/aistudio/1798548185758_bc00042d.png';

  return (
    <section id="video-tour" className="bg-[#140E0C] py-16 sm:py-20 px-5 sm:px-8 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#231815] min-h-[340px] sm:min-h-[420px] flex items-end">
          <SafeImage
            src={backdropSrc}
            alt={featuredVideo ? featuredVideo.title : 'Shiv Shakti Boys Hostel virtual walkthrough'}
            className="absolute inset-0 w-full h-full object-cover object-[50%_40%] scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#140E0C]/95 via-[#140E0C]/75 to-[#140E0C]/28" />

          <div className="relative z-10 w-full p-7 sm:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#D8B98B]/40 bg-[#140E0C]/65 backdrop-blur-sm text-[#D8B98B] text-[11px] font-semibold tracking-[0.16em] uppercase mb-4">
                <Film className="w-3.5 h-3.5" aria-hidden="true" />
                {featuredVideo ? 'Video Walkthrough' : 'Virtual & In-Person Tour'}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight mb-3">
                {featuredVideo
                  ? featuredVideo.title
                  : 'Experience Shiv Shakti Before You Move In'}
              </h2>
              <p className="text-sm sm:text-base text-[#EFE6DB] leading-relaxed mb-6">
                {featuredVideo?.description ||
                  'Step inside our clean rooms, dining hall, and quiet study lounges—or schedule a guided hostel tour at a time that suits you.'}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {featuredVideo ? (
                  <button
                    type="button"
                    onClick={() => setPlayerOpen(true)}
                    className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#B8512A] hover:bg-[#C96036] text-white text-sm font-semibold glow-orange-btn cursor-pointer transition-all"
                  >
                    <Play className="w-4 h-4 fill-white" aria-hidden="true" />
                    Watch Hostel Tour
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={onScheduleVisit}
                  className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold cursor-pointer transition-all ${
                    featuredVideo
                      ? 'border border-white/20 bg-[#140E0C]/65 hover:bg-white/10 text-white'
                      : 'bg-[#B8512A] hover:bg-[#C96036] text-white glow-orange-btn'
                  }`}
                >
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  Schedule a Hostel Visit
                </button>
              </div>
            </div>

            {videos.length > 1 && (
              <div className="flex flex-col gap-2 w-full lg:w-72 shrink-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D8B98B]">
                  More Tour Videos ({videos.length})
                </p>
                {videos.slice(0, 4).map((vid) => {
                  const active = vid.id === featuredVideo?.id;
                  return (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(vid.id);
                        setPlayerOpen(true);
                      }}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#B8512A]/20 border-[#B8512A]/50 text-white'
                          : 'bg-[#140E0C]/70 border-white/10 hover:border-white/25 text-[#EFE6DB]'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-lg bg-[#B8512A]/85 text-white flex items-center justify-center shrink-0">
                        <Play className="w-3.5 h-3.5 ml-0.5 fill-white" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium truncate">{vid.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Video Player Modal */}
      <AnimatePresence>
        {playerOpen && featuredVideo && videoInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] bg-black/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={() => setPlayerOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={featuredVideo.title}
          >
            <button
              type="button"
              onClick={() => setPlayerOpen(false)}
              aria-label="Close video player"
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/10 hover:bg-[#B8512A] text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-2xl overflow-hidden bg-[#140E0C] border border-white/15 shadow-2xl"
            >
              {videoInfo.kind === 'youtube' || videoInfo.kind === 'vimeo' ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={videoInfo.embedUrl}
                    title={featuredVideo.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <video
                  src={videoInfo.embedUrl}
                  poster={featuredVideo.thumbnailUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[75vh] bg-black"
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

import { motion } from 'framer-motion';
import { Quote, Star } from 'lucide-react';
import { TestimonialRecord } from '../../types/hostel';

export function TestimonialsSection({ testimonials }: { testimonials: TestimonialRecord[] }) {
  if (!testimonials || testimonials.length === 0) return null;

  const avgRating = (
    testimonials.reduce((sum, t) => sum + (Number(t.rating) || 5), 0) / testimonials.length
  ).toFixed(1);

  return (
    <section id="reviews" className="bg-[#140E0C] py-20 sm:py-24 px-5 sm:px-8 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <span className="inline-block px-3.5 py-1 rounded-full border border-[#D8B98B]/35 bg-[#D8B98B]/10 text-[#D8B98B] text-[11px] font-semibold tracking-[0.16em] uppercase mb-4">
              Resident &amp; Parent Reviews
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white">
              Trusted by <span className="text-[#DE7E52]">Students &amp; Parents</span>
            </h2>
          </div>

          <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#231815] border border-[#D8B98B]/30 shrink-0 self-start md:self-auto">
            <span className="font-serif text-2xl font-bold text-white tabular-nums">{avgRating}</span>
            <div>
              <div className="flex items-center gap-0.5 text-[#D8B98B]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-[#D8B98B]" aria-hidden="true" />
                ))}
              </div>
              <span className="text-[11px] text-[#C9BEB3]">
                Based on {testimonials.length} sample reviews
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {testimonials.map((review, idx) => {
            const stars = Math.min(5, Math.max(1, Math.round(review.rating || 5)));
            const initials = review.name
              .split(' ')
              .slice(0, 2)
              .map((n) => n[0]?.toUpperCase() || '')
              .join('');

            return (
              <motion.article
                key={review.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.06, 0.24) }}
                className="flex flex-col bg-[#231815] border border-white/10 hover:border-[#D8B98B]/35 rounded-3xl p-6 transition-colors"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-0.5 text-[#D8B98B]" aria-label={`${stars} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < stars ? 'fill-[#D8B98B]' : 'text-white/15'}`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <Quote className="w-5 h-5 text-[#DE7E52]/50" aria-hidden="true" />
                </div>

                <p className="text-sm text-[#EFE6DB] leading-relaxed mb-6 flex-1">
                  &ldquo;{review.quote}&rdquo;
                </p>

                <div className="pt-4 border-t border-white/8 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full bg-[#B8512A]/15 border border-[#B8512A]/30 text-[#DE7E52] text-xs font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{review.name}</p>
                    <p className="text-[11px] text-[#C9BEB3] truncate">{review.role}</p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

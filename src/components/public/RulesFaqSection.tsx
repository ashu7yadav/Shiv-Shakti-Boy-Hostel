import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import { FAQ_CATEGORIES } from '../../data/defaults';
import { FaqRecord } from '../../types/hostel';

export function RulesFaqSection({ faqs }: { faqs: FaqRecord[] }) {
  const [category, setCategory] = useState<string>('All');
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null);

  const filtered = useMemo(() => {
    if (category === 'All') return faqs;
    return faqs.filter((f) => f.category === category);
  }, [faqs, category]);

  if (!faqs || faqs.length === 0) return null;

  return (
    <section id="faq" className="bg-[#1C1411] py-20 sm:py-24 px-5 sm:px-8 border-t border-white/5">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#D8B98B]/35 bg-[#D8B98B]/10 text-[#D8B98B] text-[11px] font-semibold tracking-[0.16em] uppercase mb-4">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Hostel Rules &amp; FAQs
          </span>
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white mb-4">
            Clear Policies. <span className="text-[#DE7E52]">Zero Surprises.</span>
          </h2>
          <p className="text-sm sm:text-base text-[#C9BEB3] max-w-2xl mx-auto">
            Answers on entry timings, security deposit, meals, visitor policies, and move-in documents.
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {FAQ_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#B8512A] text-white glow-orange-btn'
                    : 'bg-[#231815] text-[#C9BEB3] border border-white/10 hover:border-white/25 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {filtered.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div
                key={faq.id}
                className={`bg-[#231815] border rounded-2xl overflow-hidden transition-colors ${
                  isOpen ? 'border-[#B8512A]/45' : 'border-white/10 hover:border-white/20'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#D8B98B] mb-1">
                      {faq.category}
                    </span>
                    <span className="text-sm sm:text-base font-semibold text-white">
                      {faq.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-[#D8B98B] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-5 pt-1 text-sm text-[#C9BEB3] leading-relaxed border-t border-white/6">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Coffee, Moon, Sun, Sunrise, Utensils } from 'lucide-react';
import { MessMenuDayRecord } from '../../types/hostel';
import { getTodayDayId } from '../../utils/validation';

export function MessMenuSection({ menu }: { menu: MessMenuDayRecord[] }) {
  const todayId = getTodayDayId();
  const [selectedDayId, setSelectedDayId] = useState<string>(todayId);

  if (!menu || menu.length === 0) return null;

  const activeDay = menu.find((d) => d.id === selectedDayId) || menu[0];

  const meals = [
    {
      label: 'Breakfast',
      time: '7:30 – 9:00 AM',
      items: activeDay.breakfast || 'Confirmed at hostel',
      icon: Sunrise,
    },
    {
      label: 'Lunch',
      time: '12:30 PM onwards',
      items: activeDay.lunch || 'Confirmed at hostel',
      icon: Sun,
    },
    {
      label: 'Daily Tea',
      time: 'Included Daily',
      items: activeDay.snacks || 'Fresh hot chai served daily with breakfast',
      icon: Coffee,
    },
    {
      label: 'Dinner',
      time: '7:30 – 8:45 PM',
      items: activeDay.dinner || 'Confirmed at hostel',
      icon: Moon,
    },
  ];

  return (
    <section id="mess-menu" className="bg-[#1C1411] py-20 sm:py-24 px-5 sm:px-8 border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border border-[#D8B98B]/35 bg-[#D8B98B]/10 text-[#D8B98B] text-[11px] font-semibold tracking-[0.16em] uppercase mb-4">
            <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
            Weekly Mess Menu
          </span>
          <h2 className="font-serif text-3xl sm:text-5xl font-bold text-white mb-4">
            Fresh, Hygienic <span className="text-[#DE7E52]">Homestyle Meals</span>
          </h2>
          <p className="text-sm sm:text-base text-[#C9BEB3] max-w-2xl mx-auto">
            A balanced weekly meal plan prepared in a clean kitchen so you stay focused on studies and work.
          </p>
        </div>

        {/* Day Selector Tabs */}
        <div
          role="tablist"
          aria-label="Select day of week for mess menu"
          className="flex flex-wrap items-center justify-center gap-2 mb-10"
        >
          {menu.map((entry) => {
            const active = entry.id === activeDay.id;
            const isToday = entry.id === todayId;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedDayId(entry.id)}
                className={`relative px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#B8512A] text-white glow-orange-btn'
                    : 'bg-[#231815] text-[#C9BEB3] border border-white/10 hover:border-white/25 hover:text-white'
                }`}
              >
                {entry.day.slice(0, 3)}
                <span className="hidden sm:inline">{entry.day.slice(3)}</span>
                {isToday && (
                  <span
                    className={`ml-1.5 text-[10px] font-semibold uppercase tracking-wide ${
                      active ? 'text-white/90' : 'text-[#D8B98B]'
                    }`}
                  >
                    Today
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Meals Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeDay.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {meals.map((meal) => {
              const Icon = meal.icon;
              return (
                <div
                  key={meal.label}
                  className="bg-[#231815] border border-white/10 hover:border-[#D8B98B]/40 rounded-3xl p-6 flex flex-col transition-colors"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-10 h-10 rounded-xl bg-[#B8512A]/15 border border-[#B8512A]/25 text-[#DE7E52] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-medium text-[#D8B98B] tabular-nums">
                      {meal.time}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-white mb-2">
                    {meal.label}
                  </h3>
                  <p className="text-sm text-[#EFE6DB] leading-relaxed">
                    {meal.items}
                  </p>
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 bg-[#231815] border border-[#D8B98B]/20 rounded-2xl px-6 py-4 text-center space-y-1.5">
          <p className="text-xs sm:text-sm text-[#EFE6DB]">
            <span className="font-semibold text-[#D8B98B]">Note:</span> Paneer 50g &middot; Egg 2 pcs &middot; Chicken 3 pcs &middot; Roti max 6 pcs &middot; Rice 2 servings &middot; Dal &amp; Sabzi are not unlimited.
          </p>
          <p className="text-xs italic text-[#D8B98B]/90">
            &ldquo;Shiv Shakti Hostel will not compromise on the children&rsquo;s food.&rdquo;
          </p>
        </div>
      </div>
    </section>
  );
}

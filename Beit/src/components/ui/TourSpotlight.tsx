import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { translateHome } from '../../features/home/homeArabic';
import { useLanguage } from '../../features/i18n/useLanguage';
import { ArrowRight, Building2, Sparkles, Wrench, X } from 'lucide-react';

type SpotlightData = {
  eyebrow: string;
  title: string;
  body: string;
  ctaLabel: string;
  to: string;
  icon: typeof Building2;
};

const CHAPTER_SPOTLIGHTS: Record<number, SpotlightData> = {
  1: {
    eyebrow: 'Private Arrival',
    title: 'Step straight into available homes',
    body: 'Browse verified buildings published by landlords and inspect vacant units.',
    ctaLabel: 'Discover buildings',
    to: '/discover',
    icon: Building2,
  },
  2: {
    eyebrow: "Residents' Lounge",
    title: 'Calm communication for every floor',
    body: 'Announcements, lease documents, and service updates in one resident portal.',
    ctaLabel: 'Join as Tenant',
    to: '/register?role=tenant',
    icon: Sparkles,
  },
  3: {
    eyebrow: 'Architectural Facade',
    title: 'Multi-building oversight for landlords',
    body: 'Track occupancy, floors, and monthly rent collection across every property.',
    ctaLabel: 'Register as Landlord',
    to: '/register?role=landlord',
    icon: Building2,
  },
  4: {
    eyebrow: 'Level 32 · Residence',
    title: 'Inspect real suites ready for rent',
    body: 'Compare floor plans, bedroom counts, and monthly rates in seconds.',
    ctaLabel: 'View vacant units',
    to: '/discover',
    icon: Building2,
  },
  5: {
    eyebrow: 'Summit & Operations',
    title: 'Fast repair dispatch with technicians',
    body: 'Photo-backed tickets, technician assignment, and live completion ratings.',
    ctaLabel: 'Explore features',
    to: '/features',
    icon: Wrench,
  },
};

export function TourSpotlight({ chapterIndex }: { chapterIndex: number }) {
  const { lang, tx } = useLanguage();
  const [dismissedChapter, setDismissedChapter] = useState<number | null>(null);

  const data = CHAPTER_SPOTLIGHTS[chapterIndex];
  const visible = Boolean(data) && dismissedChapter !== chapterIndex;

  return (
    <AnimatePresence mode="wait">
      {visible && data && (
        <motion.aside
          key={chapterIndex}
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          className="tour-spotlight"
          aria-label={translateHome(data.eyebrow, lang)}
        >
          <div className="tour-spotlight-head">
            <span className="tour-spotlight-pill">
              <data.icon size={13} aria-hidden="true" />
              <span>{translateHome(data.eyebrow, lang)}</span>
            </span>
            <button
              type="button"
              className="tour-spotlight-close"
              onClick={() => setDismissedChapter(chapterIndex)}
              aria-label={tx('Close', 'إغلاق')}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>

          <h3 className="tour-spotlight-title">{translateHome(data.title, lang)}</h3>
          <p className="tour-spotlight-body">{translateHome(data.body, lang)}</p>

          <Link to={data.to} className="tour-spotlight-cta">
            <span>{translateHome(data.ctaLabel, lang)}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

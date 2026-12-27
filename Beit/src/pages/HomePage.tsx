import { useCallback, useRef, useState } from 'react';
import '../styles/base.css';
import '../styles/stage.css';
import '../styles/ui.css';
import '../styles/home.css';
import { AlpineStage } from '../components/layout/AlpineStage';
import { SiteNav } from '../components/layout/SiteNav';
import { AltitudeRail } from '../components/ui/AltitudeRail';
import { BottomCaptions } from '../components/ui/BottomCaptions';
import { FloorCounter } from '../components/ui/FloorCounter';
import { HeroOverlay } from '../components/ui/HeroOverlay';
import { SceneTags } from '../components/ui/SceneTags';
import { TourDock } from '../components/ui/TourDock';
import { TourSpotlight } from '../components/ui/TourSpotlight';
import { useLanguage } from '../features/i18n/useLanguage';
import { useAlpineRide } from '../hooks/useAlpineRide';

/** The tour writes its labels directly on the page, so it restarts when the language changes. */
export function HomePage() {
  const { lang } = useLanguage();
  return <HomeTour key={lang} />;
}

function HomeTour() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [chapterIndex, setChapterIndex] = useState<number>(0);

  const handleChapterChange = useCallback((nextChapter: number) => {
    setChapterIndex(nextChapter);
  }, []);

  useAlpineRide(rootRef, handleChapterChange);

  return (
    <div ref={rootRef} className="home-page">
      <SiteNav />

      <div className="relative w-full">
        <div className="home-sticky-stage">
          <AlpineStage />
          <div id="ui">
            <HeroOverlay />
            <TourSpotlight chapterIndex={chapterIndex} />
            <AltitudeRail />
            <FloorCounter />
            <BottomCaptions />
            <SceneTags />
          </div>
        </div>

        <div id="scroller" />
      </div>
      <TourDock />
    </div>
  );
}

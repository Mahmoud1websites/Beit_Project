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
import { useAlpineRide } from '../hooks/useAlpineRide';

export function HomePage() {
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

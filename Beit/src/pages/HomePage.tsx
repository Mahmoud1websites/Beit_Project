import { useRef } from 'react';
import '../styles/base.css';
import '../styles/stage.css';
import '../styles/ui.css';
import '../styles/home.css';
import { AlpineStage } from '../components/layout/AlpineStage';
import { FeaturesSection } from '../components/layout/FeaturesSection';
import { TopNav } from '../components/layout/TopNav';
import { AltitudeRail } from '../components/ui/AltitudeRail';
import { BottomCaptions } from '../components/ui/BottomCaptions';
import { FloorCounter } from '../components/ui/FloorCounter';
import { HeroOverlay } from '../components/ui/HeroOverlay';
import { SceneTags } from '../components/ui/SceneTags';
import { useAlpineRide } from '../hooks/useAlpineRide';

export function HomePage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  useAlpineRide(rootRef);

  return (
    <div ref={rootRef} className="home-page">
      <AlpineStage />
      <TopNav />

      <div id="ui">
        <HeroOverlay />
        <AltitudeRail />
        <FloorCounter />
        <BottomCaptions />
        <SceneTags />
      </div>

      <div id="scroller" />
      <FeaturesSection />
    </div>
  );
}

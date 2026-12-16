import { useRef } from 'react';
import { AlpineStage } from '../components/layout/AlpineStage';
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
    <div ref={rootRef}>
      <AlpineStage />

      <div id="ui">
        <TopNav />
        <HeroOverlay />
        <AltitudeRail />
        <FloorCounter />
        <BottomCaptions />
        <SceneTags />
      </div>

      <div id="scroller" />
    </div>
  );
}

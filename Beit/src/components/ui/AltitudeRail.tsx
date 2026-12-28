import { translateHome } from '../../features/home/homeArabic';
import { useLanguage } from '../../features/i18n/useLanguage';

export function AltitudeRail() {
  const { lang, tx } = useLanguage();
  return (
    <div id="rail" className="rail ld" aria-hidden="true">
      <div className="top">01</div>
      <div className="line" />
      <div className="word">{translateHome('ALTITUDE', lang)}</div>
      <div className="dot" />
      <div id="railLab" className="lab">
        <span>01</span>
      </div>
      <div id="stat" className="stat">
        245 {tx('m²', 'م²')}
        <small>{translateHome('RESIDENCE', lang)}</small>
      </div>
    </div>
  );
}

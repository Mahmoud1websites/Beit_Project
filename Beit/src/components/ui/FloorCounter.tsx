import { translateHome } from '../../features/home/homeArabic';
import { useLanguage } from '../../features/i18n/useLanguage';

export function FloorCounter() {
  const { lang } = useLanguage();
  return (
    <div id="counter" className="counter ld" aria-hidden="true">
      <div id="cSm" className="sm">
        <span>{translateHome('VALLEY LEVEL', lang)}</span>
      </div>
      <div className="big">
        <div id="cWord" className="bigword">
          {translateHome('GROUND FLOOR', lang)}
        </div>
        <div id="cNum" className="num hidden" />
      </div>
    </div>
  );
}

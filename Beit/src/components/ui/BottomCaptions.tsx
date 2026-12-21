import { TIMELINE_TICKS } from '../../assets/alpineTowerMedia';

export function BottomCaptions() {
  return (
    <>
      <div id="info" className="info" aria-hidden="true">
        <svg viewBox="0 0 12 16">
          <path d="M2 14V2h5a3 3 0 0 1 0 6H2" />
        </svg>
        <span id="infoT">24/7 SKI VALET</span>
      </div>

      <div id="dashes" className="dashes" aria-hidden="true">
        <i className="on" />
        <i />
        <i />
        <i />
        <i />
      </div>

      <div id="resi" className="resi" aria-hidden="true">
        BEIT RESIDENCES
      </div>

      <div id="tl" className="tl" aria-hidden="true">
        <div className="ln" />
        {TIMELINE_TICKS.map((tick, index) => (
          <div key={tick.label}>
            <div className={`tk p${index}`} />
            <div className={`tt p${index}`}>{tick.label}</div>
          </div>
        ))}
        <div id="scrub" />
        <div id="now">16:00 · GOLDEN HOUR</div>
      </div>
    </>
  );
}

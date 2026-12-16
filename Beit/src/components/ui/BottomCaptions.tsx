import { Fragment } from 'react';
import { TIMELINE_TICKS } from '../../assets/alpineTowerMedia';

export function BottomCaptions() {
  return (
    <>
      <div className="info" id="info">
        <svg viewBox="0 0 10 14" aria-hidden="true">
          <path d="M8 1L2 7l6 6" />
        </svg>
        <span id="infoT">24/7 SKI VALET</span>
      </div>

      <div className="dashes" id="dashes" aria-hidden="true">
        <i className="on" />
        <i />
        <i />
        <i />
        <i />
      </div>

      <div className="resi" id="resi">
        THREE-BEDROOM RESIDENCE
      </div>

      <div className="tl" id="tl">
        <div className="ln" />
        {TIMELINE_TICKS.map((tick, idx) => (
          <Fragment key={tick.label}>
            <div className={`tk p${idx}`} />
            <div className={`tt p${idx}`}>{tick.label}</div>
          </Fragment>
        ))}
        <div id="scrub" />
        <div id="now">16:00 · GOLDEN HOUR</div>
      </div>
    </>
  );
}

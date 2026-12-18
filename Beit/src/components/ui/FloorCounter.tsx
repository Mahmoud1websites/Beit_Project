export function FloorCounter() {
  return (
    <div id="counter" className="counter ld" aria-hidden="true">
      <div id="cSm" className="sm">
        <span>VALLEY LEVEL</span>
      </div>
      <div className="big">
        <div id="cWord" className="bigword">
          GROUND FLOOR
        </div>
        <div id="cNum" className="num hidden" />
      </div>
    </div>
  );
}

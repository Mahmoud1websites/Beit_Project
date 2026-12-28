import { STILL_URLS } from '../../assets/alpineTowerMedia';

export function AlpineStage() {
  return (
    <div id="stage">
      {STILL_URLS.map((src, k) => (
        <div key={k} className="layer" data-k={k}>
          <img src={src} alt="" loading="eager" decoding="async" />
        </div>
      ))}
      <canvas id="flight" />
      <div id="trace" />
      <div id="shade" />
    </div>
  );
}

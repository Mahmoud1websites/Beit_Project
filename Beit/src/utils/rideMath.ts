import { IMG_AR, STILL_KEYS, T_END } from '../assets/alpineTowerMedia';
import type { CoverDimensions, LayerState, RailLabelState } from '../types/alpineRide';

export function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

export function ease(x: number): number {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export function getTourDenom(): number {
  const scroller = document.getElementById('scroller');
  const tourHeight = scroller ? scroller.offsetHeight : document.documentElement.scrollHeight;
  return Math.max(1, (tourHeight - window.innerHeight) * 0.92);
}

export function scrollToTourTime(t: number, behavior: ScrollBehavior = 'smooth'): void {
  const clamped = Math.max(0, Math.min(T_END, t));
  const y = (clamped / T_END) * getTourDenom();
  window.scrollTo({ top: y, behavior });
}

export function getTourChapterIndex(t: number): number {
  if (t < 1.65) return 0;
  if (t < 3.4) return 1;
  if (t < 4.35) return 2;
  if (t < 5.6) return 3;
  if (t < 8.1) return 4;
  return 5;
}

export function computeCoverSize(w: number, h: number): CoverDimensions {
  const safeW = Math.max(1, w);
  const safeH = Math.max(1, h);
  let iw: number;
  let ih: number;

  if (safeW / safeH > IMG_AR) {
    iw = safeW;
    ih = safeW / IMG_AR;
  } else {
    ih = safeH;
    iw = safeH * IMG_AR;
  }

  return {
    w: safeW,
    h: safeH,
    iw: Math.ceil(iw),
    ih: Math.ceil(ih),
  };
}

export function evalLayerState(
  k: number,
  t: number,
  dims: CoverDimensions
): LayerState {
  const keys = STILL_KEYS[k];
  const first = keys[0];
  const last = keys[keys.length - 1];

  let opacity: number;
  let scale: number;
  let panX: number;
  let panY: number;

  if (t <= first[0]) {
    opacity = first[0] === 0 ? first[1] : 0;
    scale = first[2];
    panX = first[3];
    panY = first[4];
  } else if (t >= last[0]) {
    opacity = last[0] === 10 ? last[1] : 0;
    scale = last[2];
    panX = last[3];
    panY = last[4];
  } else {
    let idx = 0;
    while (idx < keys.length - 2 && t > keys[idx + 1][0]) {
      idx++;
    }
    const a = keys[idx];
    const b = keys[idx + 1];
    const span = b[0] - a[0];
    const u = span > 0 ? ease((t - a[0]) / span) : 0;

    opacity = a[1] + (b[1] - a[1]) * u;
    scale = a[2] + (b[2] - a[2]) * u;
    panX = a[3] + (b[3] - a[3]) * u;
    panY = a[4] + (b[4] - a[4]) * u;
  }

  if (k === 6 && dims.iw * scale > 1.3 * dims.w) {
    const f = dims.w / dims.h < 0.6 ? 0.7 : 0.645;
    panX += ((0.5 - f) * dims.iw * scale) / dims.w;
  }

  const maxPanX = Math.max(0, (dims.iw * scale - dims.w) / 2 / dims.w);
  const maxPanY = Math.max(0, (dims.ih * scale - dims.h) / 2 / dims.h);
  panX = clamp(panX, -maxPanX, maxPanX);
  panY = clamp(panY, -maxPanY, maxPanY);

  return { opacity, scale, panX, panY };
}

export function mapScenePoint(
  u: number,
  v: number,
  dims: CoverDimensions,
  scale: number,
  panX: number,
  panY: number
): { x: number; y: number } {
  const x0 = (dims.w - dims.iw) / 2 + u * dims.iw;
  const y0 = (dims.h - dims.ih) / 2 + v * dims.ih;
  return {
    x: dims.w / 2 + (x0 - dims.w / 2) * scale + panX * dims.w,
    y: dims.h / 2 + (y0 - dims.h / 2) * scale + panY * dims.h,
  };
}

export function getLevelNumber(t: number): number | null {
  if (t < 4.35) return null;
  if (t < 4.6) return 1;
  if (t < 4.85) return 2;
  if (t < 5.0) return 3;
  if (t < 5.12) return 8;
  if (t < 5.24) return 14;
  if (t < 5.36) return 21;
  if (t < 5.46) return 27;
  if (t < 5.56) return 33;
  if (t < 5.66) return 34;
  if (t < 5.76) return 36;
  if (t < 6.45) return 32;
  return Math.min(48, 32 + Math.floor(((t - 6.45) / 1.05) * 16));
}

export function getRailLabelState(t: number): RailLabelState {
  if (t < 1.7) return { text: '01', small: false, index: 0 };
  if (t < 3.4) return { text: 'ARRIVAL', small: true, index: 1 };
  if (t < 4.35) return { text: 'LOUNGE', small: true, index: 2 };
  if (t < 5.6) return { text: 'FACADE', small: true, index: 3 };
  if (t < 6.9) return { text: 'RESIDENCE', small: true, index: 4 };
  if (t < 8.3) return { text: 'PANORAMIC', small: true, index: 5 };
  if (t < 9.25) return { text: 'ROOFTOP', small: true, index: 6 };
  return { text: '01', small: false, index: 7 };
}

export function getActiveDashIndex(t: number): number {
  if (t < 3.3) return 0;
  if (t < 4.35) return 1;
  if (t < 6.6) return 2;
  if (t < 8.1) return 3;
  return 4;
}

export function getTimelineReadout(t: number): {
  pct: number;
  time: string;
  phase: string;
} {
  const f = clamp((t - 5.6) / 3.65, 0, 1);
  const totalMinutes = 16 * 60 + Math.round(f * 270);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  const phase = t < 7.0 ? 'GOLDEN HOUR' : t < 8.2 ? 'SUNSET' : 'DINING';
  return {
    pct: f * 100,
    time: `${hh}:${mm}`,
    phase,
  };
}

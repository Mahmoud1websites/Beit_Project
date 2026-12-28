export type LayerKeyframe = readonly [
  t: number,
  opacity: number,
  scale: number,
  panX: number,
  panY: number,
];

export interface LayerState {
  opacity: number;
  scale: number;
  panX: number;
  panY: number;
}

export interface SceneTagSpec {
  text: string;
  k: number;
  u: number;
  v: number;
  inTime: number;
  outTime: number;
  roleLabel: string;
  detail: string;
  ctaLabel: string;
  to: string;
}

export interface TourChapterSpec {
  id: string;
  label: string;
  t: number;
}

export interface TimelineTickSpec {
  pct: number;
  label: string;
}

export type ClipSpan = readonly [start: number, end: number];

export interface RailLabelState {
  text: string;
  small: boolean;
  index: number;
}

export interface CoverDimensions {
  w: number;
  h: number;
  iw: number;
  ih: number;
}

export interface FlightClipSlot {
  index: number;
  totalFrames: number;
  blobs: Array<Blob | undefined>;
  avail: number;
  done: boolean;
  failed: boolean;
}

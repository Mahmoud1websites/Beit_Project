import { CLIP_SPANS, CLIP_URLS } from '../assets/alpineTowerMedia';
import type { FlightClipSlot } from '../types/alpineRide';

const MAX_IN_FLIGHT_DECODES = 6;

interface WorkerMessage {
  type: 'meta' | 'frame' | 'done' | 'error';
  clipIndex: number;
  totalFrames?: number;
  frameIndex?: number;
  blob?: Blob;
}

export function resolveClipAtTime(t: number): {
  clipIndex: number;
  progress: number;
  isHold: boolean;
} | null {
  if (t < CLIP_SPANS[0][0] || t > 9.3) return null;

  for (let c = 0; c < CLIP_SPANS.length; c++) {
    const [start, end] = CLIP_SPANS[c];
    if (t >= start && t <= end) {
      return {
        clipIndex: c,
        progress: (t - start) / (end - start),
        isHold: false,
      };
    }
    const nextStart = c < CLIP_SPANS.length - 1 ? CLIP_SPANS[c + 1][0] : 9.3;
    if (t > end && t < nextStart) {
      return {
        clipIndex: c,
        progress: 1,
        isHold: true,
      };
    }
  }
  return null;
}

export class FlightFrameCache {
  private readonly clips: FlightClipSlot[];
  private readonly lru = new Map<string, ImageBitmap>();
  private readonly pendingDecodes = new Set<string>();
  private readonly decodeWorker: Worker;
  private readonly encodeWorkers: Worker[] = [];
  private readonly onFrameReady: () => void;

  private lastDrawnKey: string | null = null;
  private lastDrawnClip = -1;
  private lastDrawnBitmap: ImageBitmap | null = null;
  private lastCanvasW = 0;
  private lastCanvasH = 0;
  private disposed = false;

  constructor(onFrameReady: () => void) {
    this.onFrameReady = onFrameReady;
    this.clips = CLIP_URLS.map((_, index) => ({
      index,
      totalFrames: 106,
      blobs: [],
      avail: 0,
      done: false,
      failed: false,
    }));

    const shortSide = Math.min(window.innerWidth, window.innerHeight);
    const [encodeWidth, encodeHeight] = shortSide < 820 ? [1280, 720] : [1600, 900];

    const ports: MessagePort[] = [];
    for (let i = 0; i < 3; i++) {
      const worker = new Worker('/workers/jpegEncodeWorker.js');
      const channel = new MessageChannel();
      worker.postMessage({ type: 'port', port: channel.port1 }, [channel.port1]);
      this.encodeWorkers.push(worker);
      ports.push(channel.port2);
    }

    this.decodeWorker = new Worker('/workers/flightDecodeWorker.js');
    this.decodeWorker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      if (this.disposed) return;
      this.handleWorkerMessage(event.data);
    };
    this.decodeWorker.postMessage(
      {
        type: 'init',
        ports,
        urls: [...CLIP_URLS],
        encodeWidth,
        encodeHeight,
      },
      ports
    );
  }

  private get maxLru(): number {
    const shortSide = Math.min(window.innerWidth, window.innerHeight);
    return shortSide < 820 ? 40 : 70;
  }

  private handleWorkerMessage(msg: WorkerMessage): void {
    const slot = this.clips[msg.clipIndex];
    if (!slot) return;

    if (msg.type === 'meta' && typeof msg.totalFrames === 'number') {
      slot.totalFrames = msg.totalFrames;
      return;
    }

    if (msg.type === 'frame' && typeof msg.frameIndex === 'number' && msg.blob) {
      slot.blobs[msg.frameIndex] = msg.blob;
      while (slot.blobs[slot.avail]) {
        slot.avail++;
      }
      this.onFrameReady();
      return;
    }

    if (msg.type === 'done') {
      slot.done = true;
      this.onFrameReady();
      return;
    }

    if (msg.type === 'error') {
      slot.failed = true;
    }
  }

  private touchLru(key: string): ImageBitmap | undefined {
    const bmp = this.lru.get(key);
    if (!bmp) return undefined;
    this.lru.delete(key);
    this.lru.set(key, bmp);
    return bmp;
  }

  private putLru(key: string, bitmap: ImageBitmap): void {
    if (this.lru.has(key)) {
      const prev = this.lru.get(key);
      if (prev && prev !== bitmap) prev.close();
      this.lru.delete(key);
    }
    this.lru.set(key, bitmap);
    const limit = this.maxLru;
    while (this.lru.size > limit) {
      const oldestKey = this.lru.keys().next().value;
      if (oldestKey === undefined) break;
      const oldestBmp = this.lru.get(oldestKey);
      this.lru.delete(oldestKey);
      if (oldestBmp && oldestBmp !== this.lastDrawnBitmap) {
        oldestBmp.close();
      }
    }
  }

  private requestSingle(clipIndex: number, frameIndex: number): void {
    if (this.pendingDecodes.size >= MAX_IN_FLIGHT_DECODES) return;
    const slot = this.clips[clipIndex];
    if (!slot || frameIndex < 0 || frameIndex >= slot.totalFrames) return;
    const blob = slot.blobs[frameIndex];
    if (!blob) return;

    const key = `${clipIndex}:${frameIndex}`;
    if (this.lru.has(key) || this.pendingDecodes.has(key)) return;

    this.pendingDecodes.add(key);
    createImageBitmap(blob)
      .then((bitmap) => {
        this.pendingDecodes.delete(key);
        if (this.disposed) {
          bitmap.close();
          return;
        }
        this.putLru(key, bitmap);
        this.onFrameReady();
      })
      .catch(() => {
        this.pendingDecodes.delete(key);
      });
  }

  public getFrameIndex(clipIndex: number, progress: number): number {
    const slot = this.clips[clipIndex];
    const total = slot ? slot.totalFrames : 106;
    return Math.max(0, Math.min(total - 1, Math.round(progress * (total - 1))));
  }

  public requestWindow(curTime: number, targetTime: number): void {
    const curState = resolveClipAtTime(curTime);
    const targetState = resolveClipAtTime(targetTime);
    if (!curState && !targetState) return;

    const curClip = curState ? curState.clipIndex : targetState!.clipIndex;
    const curFrame = curState
      ? this.getFrameIndex(curClip, curState.progress)
      : targetState!.clipIndex === 0
        ? 0
        : (this.clips[curClip]?.totalFrames ?? 106) - 1;

    const targetClip = targetState ? targetState.clipIndex : curClip;
    const targetFrame = targetState
      ? this.getFrameIndex(targetClip, targetState.progress)
      : curFrame;

    const curTotal = this.clips[curClip]?.totalFrames ?? 106;

    if (curClip === targetClip) {
      const dir = targetFrame >= curFrame ? 1 : -1;
      const start = curFrame;
      const end = targetFrame + dir * 12;
      if (dir > 0) {
        for (let f = start; f <= Math.min(curTotal - 1, end); f++) {
          this.requestSingle(curClip, f);
        }
      } else {
        for (let f = start; f >= Math.max(0, end); f--) {
          this.requestSingle(curClip, f);
        }
      }
    } else {
      const dir = targetClip > curClip ? 1 : -1;
      const boundary = dir > 0 ? curTotal - 1 : 0;
      const step = dir > 0 ? 1 : -1;
      for (let f = curFrame; dir > 0 ? f <= boundary : f >= boundary; f += step) {
        this.requestSingle(curClip, f);
      }

      const nextClip = curClip + dir;
      if (nextClip >= 0 && nextClip < this.clips.length) {
        const nextTotal = this.clips[nextClip]?.totalFrames ?? 106;
        if (dir > 0) {
          for (let f = 0; f < Math.min(8, nextTotal); f++) {
            this.requestSingle(nextClip, f);
          }
        } else {
          for (let f = nextTotal - 1; f >= Math.max(0, nextTotal - 8); f--) {
            this.requestSingle(nextClip, f);
          }
        }
      }

      const tgtTotal = this.clips[targetClip]?.totalFrames ?? 106;
      for (let d = 0; d <= 12; d++) {
        const f = Math.max(0, Math.min(tgtTotal - 1, targetFrame + d * dir));
        this.requestSingle(targetClip, f);
      }
    }
  }

  public resolveAndDraw(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    clipIndex: number,
    frameIndex: number
  ): boolean {
    let resolvedKey = `${clipIndex}:${frameIndex}`;
    let bitmap = this.touchLru(resolvedKey);

    if (!bitmap) {
      for (let d = 1; d <= 5; d++) {
        const prevKey = `${clipIndex}:${frameIndex - d}`;
        const prevBmp = this.touchLru(prevKey);
        if (prevBmp) {
          resolvedKey = prevKey;
          bitmap = prevBmp;
          break;
        }
        const nextKey = `${clipIndex}:${frameIndex + d}`;
        const nextBmp = this.touchLru(nextKey);
        if (nextBmp) {
          resolvedKey = nextKey;
          bitmap = nextBmp;
          break;
        }
      }
    }

    if (!bitmap) {
      if (this.lastDrawnBitmap && this.lastDrawnClip === clipIndex) {
        bitmap = this.lastDrawnBitmap;
        resolvedKey = this.lastDrawnKey ?? resolvedKey;
      } else {
        return false;
      }
    }

    if (
      resolvedKey === this.lastDrawnKey &&
      bitmap === this.lastDrawnBitmap &&
      w === this.lastCanvasW &&
      h === this.lastCanvasH
    ) {
      return true;
    }

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const bw = bitmap.width;
    const bh = bitmap.height;
    const s = Math.max(w / bw, h / bh);
    const dw = bw * s;
    const dh = bh * s;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;

    ctx.drawImage(bitmap, dx, dy, dw, dh);

    if (
      this.lastDrawnBitmap &&
      this.lastDrawnBitmap !== bitmap &&
      this.lastDrawnKey &&
      !this.lru.has(this.lastDrawnKey)
    ) {
      this.lastDrawnBitmap.close();
    }

    this.lastDrawnKey = resolvedKey;
    this.lastDrawnClip = clipIndex;
    this.lastDrawnBitmap = bitmap;
    this.lastCanvasW = w;
    this.lastCanvasH = h;
    return true;
  }

  public clearDrawn(): void {
    if (
      this.lastDrawnBitmap &&
      this.lastDrawnKey &&
      !this.lru.has(this.lastDrawnKey)
    ) {
      this.lastDrawnBitmap.close();
    }
    this.lastDrawnKey = null;
    this.lastDrawnClip = -1;
    this.lastDrawnBitmap = null;
  }

  public dispose(): void {
    this.disposed = true;
    this.decodeWorker.terminate();
    for (const worker of this.encodeWorkers) {
      worker.terminate();
    }
    for (const bmp of this.lru.values()) {
      bmp.close();
    }
    this.lru.clear();
    if (this.lastDrawnBitmap) {
      this.lastDrawnBitmap.close();
      this.lastDrawnBitmap = null;
    }
  }
}

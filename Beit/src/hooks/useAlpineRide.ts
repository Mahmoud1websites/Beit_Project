import { translateHome } from '../features/home/homeArabic';
import { type RefObject, useEffect } from 'react';
import { SCENE_TAGS, T_END } from '../assets/alpineTowerMedia';
import { FlightFrameCache, resolveClipAtTime } from '../services/flightFrameCache';
import type { CoverDimensions } from '../types/alpineRide';
import {
  clamp,
  computeCoverSize,
  ease,
  evalLayerState,
  getActiveDashIndex,
  getLevelNumber,
  getRailLabelState,
  getTimelineReadout,
  getTourChapterIndex,
  getTourDenom,
  mapScenePoint,
} from '../utils/rideMath';

interface SlotState {
  value: string;
  keyNum: number;
}

/** The tour labels are written straight to the page, outside React. */
function inPageLanguage(text: string): string {
  return translateHome(text, document.documentElement.lang === 'ar' ? 'ar' : 'en');
}

function rollSlot(
  container: HTMLElement | null,
  state: SlotState,
  nextValue: string,
  dir: number,
  reducedMotion: boolean,
  className = ''
): void {
  if (!container || state.value === nextValue) return;
  state.value = nextValue;

  if (reducedMotion) {
    container.innerHTML = '';
    const span = document.createElement('span');
    if (className) span.className = className;
    span.textContent = inPageLanguage(nextValue);
    container.appendChild(span);
    return;
  }

  const oldSpans = Array.from(container.children) as HTMLElement[];
  const nextSpan = document.createElement('span');
  if (className) nextSpan.className = className;
  nextSpan.textContent = inPageLanguage(nextValue);

  const enterPct = dir >= 0 ? '100%' : '-100%';
  const exitPct = dir >= 0 ? '-100%' : '100%';
  nextSpan.style.transform = `translateY(${enterPct})`;
  nextSpan.style.opacity = '0';
  container.appendChild(nextSpan);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      nextSpan.style.transform = 'none';
      nextSpan.style.opacity = '1';
      for (const old of oldSpans) {
        old.style.transform = `translateY(${exitPct})`;
        old.style.opacity = '0';
        window.setTimeout(() => {
          if (old.parentNode === container) {
            container.removeChild(old);
          }
        }, 320);
      }
    });
  });
}

export function useAlpineRide(
  rootRef: RefObject<HTMLDivElement | null>,
  onChapterChange?: (chapterIndex: number) => void
): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const stage = root.querySelector<HTMLDivElement>('#stage');
    const layers = Array.from(root.querySelectorAll<HTMLDivElement>('#stage .layer'));
    const heroImg = root.querySelector<HTMLImageElement>('#stage .layer[data-k="0"] img');
    const canvas = root.querySelector<HTMLCanvasElement>('#flight');
    const traceEl = root.querySelector<HTMLDivElement>('#trace');
    const navEl = root.querySelector<HTMLElement>('nav.main');
    const heroOverlayEl = root.querySelector<HTMLDivElement>('#ui .hero-overlay');
    const dotsEl = root.querySelector<HTMLDivElement>('#ui .dots');
    const railEl = root.querySelector<HTMLDivElement>('#rail');
    const railLabEl = root.querySelector<HTMLDivElement>('#railLab');
    const statEl = root.querySelector<HTMLDivElement>('#stat');
    const counterEl = root.querySelector<HTMLDivElement>('#counter');
    const cSmEl = root.querySelector<HTMLDivElement>('#cSm');
    const cWordEl = root.querySelector<HTMLDivElement>('#cWord');
    const cNumEl = root.querySelector<HTMLDivElement>('#cNum');
    const infoEl = root.querySelector<HTMLDivElement>('#info');
    const infoTextEl = root.querySelector<HTMLSpanElement>('#infoT');
    const dashesEl = root.querySelector<HTMLDivElement>('#dashes');
    const resiEl = root.querySelector<HTMLDivElement>('#resi');
    const tlEl = root.querySelector<HTMLDivElement>('#tl');
    const scrubEl = root.querySelector<HTMLDivElement>('#scrub');
    const nowEl = root.querySelector<HTMLDivElement>('#now');
    const tagEls = Array.from(root.querySelectorAll<HTMLDivElement>('#ui .tag'));

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionMq.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionMq.addEventListener('change', onMotionChange);

    let dims: CoverDimensions = computeCoverSize(window.innerWidth, window.innerHeight);

    const applyCoverDims = () => {
      dims = computeCoverSize(window.innerWidth, window.innerHeight);
      if (stage) {
        stage.style.setProperty('--iw', `${dims.iw}px`);
        stage.style.setProperty('--ih', `${dims.ih}px`);
      }
    };
    applyCoverDims();

    let cur = 0;
    let target = 0;
    let introStarted = false;
    let introAt = performance.now();
    let rafId = 0;
    let needsRender = true;
    let lastChapter = -1;

    const smallCounterState: SlotState = { value: 'VALLEY LEVEL', keyNum: 0 };
    const numState: SlotState = { value: '', keyNum: 0 };
    const railState: SlotState = { value: '01', keyNum: 0 };
    let prevWord = 'GROUND FLOOR';
    let prevInfo = '24/7 SKI VALET';

    const playIntro = () => {
      if (introStarted) return;
      introStarted = true;
      introAt = performance.now();
      root.classList.add('ready');

      if (reducedMotion) return;

      const animateIn = (el: HTMLElement | null, delay: number, y: number) => {
        if (!el || typeof el.animate !== 'function') return;
        const from: Keyframe = {
          opacity: 0,
          transform: y !== 0 ? `translateY(${y}px)` : 'none',
        };
        const to: Keyframe = {
          opacity: 1,
          transform: 'none',
        };
        el.animate([from, to], {
          duration: 1000,
          delay,
          easing: 'cubic-bezier(.2,.8,.2,1)',
          fill: 'backwards',
        });
      };

      animateIn(navEl, 50, -14);
      animateIn(railEl, 350, 0);
      animateIn(counterEl, 550, 16);
    };

    const failsafe1 = window.setTimeout(playIntro, 2500);
    const failsafe2 = window.setTimeout(playIntro, 4000);

    if (heroImg) {
      const triggerFromImg = () => {
        if (typeof heroImg.decode === 'function') {
          heroImg.decode().then(playIntro).catch(playIntro);
        } else {
          playIntro();
        }
      };
      if (heroImg.complete && heroImg.naturalWidth > 0) {
        triggerFromImg();
      } else {
        heroImg.addEventListener('load', triggerFromImg, { once: true });
        heroImg.addEventListener('error', playIntro, { once: true });
      }
    }

    const cache = new FlightFrameCache(() => {
      needsRender = true;
    });

    const computeTarget = () => {
      const denom = getTourDenom();
      target = clamp((window.scrollY / denom) * T_END, 0, T_END);
    };

    const onScroll = () => {
      computeTarget();
      needsRender = true;
    };

    const onResize = () => {
      applyCoverDims();
      computeTarget();
      needsRender = true;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    computeTarget();

    const ctx = canvas ? canvas.getContext('2d', { alpha: false }) : null;

    const render = (t: number, now: number) => {
      const layerStates = layers.map((el, k) => {
        const st = evalLayerState(k, t, dims);
        el.style.opacity = String(st.opacity);
        el.style.transform = `translate(${st.panX * dims.w}px, ${st.panY * dims.h}px) scale(${st.scale})`;
        el.style.visibility = st.opacity <= 0.001 ? 'hidden' : 'visible';
        return st;
      });

      cache.requestWindow(t, target);

      let flightOn = false;
      const clipState = resolveClipAtTime(t);
      if (canvas && ctx && clipState) {
        const frameIdx = cache.getFrameIndex(clipState.clipIndex, clipState.progress);
        const drew = cache.resolveAndDraw(
          canvas,
          ctx,
          dims.w,
          dims.h,
          clipState.clipIndex,
          frameIdx
        );
        if (drew) {
          const canvasOpacity = t <= 9.0 ? 1 : clamp(1 - (t - 9.0) / 0.3, 0, 1);
          canvas.style.opacity = String(canvasOpacity);
          flightOn = canvasOpacity === 1;
        } else {
          canvas.style.opacity = '0';
        }
      } else if (canvas) {
        canvas.style.opacity = '0';
        if (t < 1.2) {
          cache.clearDrawn();
        }
      }

      const ik = introStarted ? clamp((now - introAt - 450) / 900, 0, 1) : 0;
      const ie = reducedMotion ? 1 : 1 - Math.pow(1 - ik, 3);
      const hk = clamp((t - 1.2) / 0.45, 0, 1);

      if (heroOverlayEl) {
        heroOverlayEl.classList.toggle('hero-overlay--hidden', t > 0.5);
      }

      const chapter = getTourChapterIndex(t);
      if (chapter !== lastChapter) {
        lastChapter = chapter;
        onChapterChange?.(chapter);
      }

      if (dotsEl) {
        dotsEl.style.opacity = String((1 - hk) * ie);
        dotsEl.style.filter = hk > 0 ? `blur(${8 * hk}px)` : 'none';
        dotsEl.style.transform = `translateY(${-30 * hk + (1 - ie) * 16}px)`;
        dotsEl.style.pointerEvents = hk > 0.5 ? 'none' : 'auto';
      }

      if (counterEl) {
        counterEl.classList.toggle('big-on', t >= 1.7);
      }

      const smallLabel = t < 8.1 ? 'VALLEY LEVEL' : 'SUMMIT LEVEL';
      const smallKey = t < 8.1 ? 0 : 1;
      if (smallCounterState.keyNum !== smallKey) {
        const dir = smallKey > smallCounterState.keyNum ? 1 : -1;
        smallCounterState.keyNum = smallKey;
        rollSlot(cSmEl, smallCounterState, smallLabel, dir, reducedMotion);
      }

      const wordText = t < 4.35 ? 'GROUND FLOOR' : 'LEVEL';
      if (cWordEl && prevWord !== wordText) {
        prevWord = wordText;
        cWordEl.textContent = inPageLanguage(wordText);
      }

      const lvl = getLevelNumber(t);
      if (cNumEl) {
        if (lvl === null) {
          cNumEl.classList.add('hidden');
        } else {
          cNumEl.classList.remove('hidden');
          const padded = String(lvl).padStart(2, '0');
          if (numState.value !== padded) {
            const dir = lvl >= numState.keyNum ? 1 : -1;
            numState.keyNum = lvl;
            rollSlot(cNumEl, numState, padded, dir, reducedMotion);
          }
        }
      }

      if (infoEl) {
        infoEl.classList.toggle('show', t >= 1.7 && t < 9.25);
      }
      const nextInfo = t < 5.5 ? '24/7 SKI VALET' : '245 m² · 3 BEDROOMS';
      if (infoTextEl && prevInfo !== nextInfo) {
        prevInfo = nextInfo;
        infoTextEl.textContent = inPageLanguage(nextInfo);
      }

      if (dashesEl) {
        dashesEl.classList.toggle('show', t >= 1.7 && t < 5.55);
        const activeDash = getActiveDashIndex(t);
        const bars = dashesEl.children;
        for (let i = 0; i < bars.length; i++) {
          bars[i].classList.toggle('on', i === activeDash);
        }
      }

      const railNext = getRailLabelState(t);
      if (railState.keyNum !== railNext.index) {
        const dir = railNext.index > railState.keyNum ? 1 : -1;
        railState.keyNum = railNext.index;
        rollSlot(
          railLabEl,
          railState,
          railNext.text,
          dir,
          reducedMotion,
          railNext.small ? 'small' : ''
        );
      }

      statEl?.classList.toggle('show', t >= 4.75 && t < 5.6);
      resiEl?.classList.toggle('show', t >= 5.6 && t < 8.1);

      const tlVisible = t >= 5.6 && t < 9.25;
      tlEl?.classList.toggle('show', tlVisible);
      const { pct, time, phase } = getTimelineReadout(t);
      const label = `${time} · ${inPageLanguage(phase)}`;
      if (scrubEl) {
        scrubEl.style.left = `${pct}%`;
      }
      if (nowEl) {
        nowEl.style.left = `${pct}%`;
        if (nowEl.textContent !== label) {
          nowEl.textContent = label;
        }
      }

      for (let i = 0; i < SCENE_TAGS.length; i++) {
        const tag = SCENE_TAGS[i];
        const tagEl = tagEls[i];
        if (!tagEl) continue;
        const st = layerStates[tag.k];
        const useUnzoomed = flightOn && tag.k >= 1 && tag.k <= 5;
        const sc = useUnzoomed ? 1 : st.scale;
        const px = useUnzoomed ? 0 : st.panX;
        const py = useUnzoomed ? 0 : st.panY;

        const pt = mapScenePoint(tag.u, tag.v, dims, sc, px, py);
        const tagW = tagEl.offsetWidth || 120;
        const half = tagW / 2 + 8;
        const clampedX = clamp(pt.x, half, Math.max(half, dims.w - half));

        tagEl.style.left = `${clampedX}px`;
        tagEl.style.top = `${pt.y}px`;

        const inWindow = t >= tag.inTime && t <= tag.outTime;
        const visibleLayer = useUnzoomed || st.opacity > 0.4;
        tagEl.classList.toggle('show', inWindow && visibleLayer);
      }

      const nightState = layerStates[6];
      if (traceEl) {
        if (nightState && nightState.opacity > 0.01) {
          const topPt = mapScenePoint(
            0.7715,
            0.17,
            dims,
            nightState.scale,
            nightState.panX,
            nightState.panY
          );
          const botPt = mapScenePoint(
            0.7715,
            0.875,
            dims,
            nightState.scale,
            nightState.panX,
            nightState.panY
          );
          const tk = clamp((t - 9.5) / 0.5, 0, 1);
          traceEl.style.left = `${topPt.x}px`;
          traceEl.style.top = `${topPt.y}px`;
          traceEl.style.height = `${Math.max(0, botPt.y - topPt.y)}px`;
          traceEl.style.transform = `scaleY(${ease(tk)})`;
          traceEl.style.opacity = String(Math.min(1, 3 * tk));
        } else {
          traceEl.style.opacity = '0';
        }
      }
    };

    render(0, performance.now());

    const tick = (now: number) => {
      if (reducedMotion) {
        if (cur !== target) {
          cur = target;
          needsRender = true;
        }
      } else {
        const diff = target - cur;
        if (Math.abs(diff) < 0.0005) {
          if (cur !== target) {
            cur = target;
            needsRender = true;
          }
        } else {
          cur += diff * 0.085;
          needsRender = true;
        }
      }

      const introRunning = introStarted && now - introAt < 1500;
      if (needsRender || introRunning) {
        needsRender = false;
        render(cur, now);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(failsafe1);
      window.clearTimeout(failsafe2);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      motionMq.removeEventListener('change', onMotionChange);
      cache.dispose();
    };
  }, [rootRef, onChapterChange]);
}

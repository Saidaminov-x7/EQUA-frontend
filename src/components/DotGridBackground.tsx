import { useEffect, useRef } from 'react';
import { animate } from 'framer-motion';
import { drawDotGridFrame, shouldAnimateDotGrid, type DotGridPointer } from './dotGridBackgroundCanvas';

const FRAME_INTERVAL = 1000 / 30;
const POINTER_ANIMATION_MS = 700;
const MAX_PIXEL_RATIO = 2;

export default function DotGridBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const host = canvas?.parentElement;
    if (!canvas || !context || !host) return;

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mousePreference = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
    let left = Number.NaN;
    let top = Number.NaN;
    let width = -1;
    let height = -1;
    let pixelRatio = 1;
    let mouseDesktop = false;
    let pointer: DotGridPointer | null = null;
    let lastPointerMove = 0;
    let lastFrameTime = Number.NEGATIVE_INFINITY;
    let animationControls: ReturnType<typeof animate> | null = null;

    const stopAnimation = () => {
      animationControls?.stop();
      animationControls = null;
    };

    const render = (time: number) => {
      if (document.hidden) return;
      if (time - lastFrameTime < FRAME_INTERVAL) return;
      lastFrameTime = time;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      drawDotGridFrame(
        context,
        width,
        height,
        time,
        document.documentElement.classList.contains('dark'),
        motionPreference.matches,
        mouseDesktop,
        pointer,
      );
    };

    const startAnimation = () => {
      if (animationControls || !shouldAnimateDotGrid(mouseDesktop, pointer, motionPreference.matches, document.hidden)) return;
      animationControls = animate(0, 1, {
        duration: 1,
        ease: 'linear',
        repeat: Infinity,
        onUpdate: () => {
          const time = performance.now();
          if (mouseDesktop && pointer !== null && time - lastPointerMove >= POINTER_ANIMATION_MS) pointer = null;
          render(time);
          if (mouseDesktop && pointer === null) stopAnimation();
        },
      });
    };

    const redraw = () => {
      stopAnimation();
      lastFrameTime = Number.NEGATIVE_INFINITY;
      render(performance.now());
      startAnimation();
    };

    const resize = () => {
      const bounds = host.getBoundingClientRect();
      const nextPixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      const nextMouseDesktop = mousePreference.matches;
      const modeChanged = mouseDesktop !== nextMouseDesktop;
      if (left === bounds.left && top === bounds.top && width === bounds.width && height === bounds.height && pixelRatio === nextPixelRatio && !modeChanged) return;
      left = bounds.left;
      top = bounds.top;
      width = bounds.width;
      height = bounds.height;
      pixelRatio = nextPixelRatio;
      mouseDesktop = nextMouseDesktop;
      if (modeChanged) pointer = null;
      canvas.style.left = `${left}px`;
      canvas.style.top = `${top}px`;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      redraw();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!mouseDesktop || event.pointerType !== 'mouse' || motionPreference.matches) return;
      const bounds = host.getBoundingClientRect();
      pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      lastPointerMove = performance.now();
      render(lastPointerMove);
      startAnimation();
    };

    const handlePointerLeave = () => {
      if (!mouseDesktop || pointer === null) return;
      pointer = null;
      stopAnimation();
      render(performance.now());
    };

    const handleVisibilityChange = () => {
      if (document.hidden) stopAnimation();
      else redraw();
    };
    const handleHostAnimationEnd = (event: AnimationEvent) => {
      if (event.target === host) resize();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    const themeObserver = new MutationObserver(redraw);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    host.addEventListener('pointermove', handlePointerMove);
    host.addEventListener('pointerleave', handlePointerLeave);
    motionPreference.addEventListener('change', redraw);
    mousePreference.addEventListener('change', resize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('resize', resize);
    host.addEventListener('animationend', handleHostAnimationEnd);
    resize();

    return () => {
      stopAnimation();
      observer.disconnect();
      themeObserver.disconnect();
      host.removeEventListener('pointermove', handlePointerMove);
      host.removeEventListener('pointerleave', handlePointerLeave);
      motionPreference.removeEventListener('change', redraw);
      mousePreference.removeEventListener('change', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', resize);
      host.removeEventListener('animationend', handleHostAnimationEnd);
    };
  }, []);

  return <canvas ref={canvasRef} className="admin-dot-grid-canvas" aria-hidden="true" />;
}

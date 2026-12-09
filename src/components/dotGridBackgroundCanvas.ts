const LIGHT_DOT_RGB = '42,42,40';
const DARK_DOT_RGB = '242,243,243';
const LIGHT_DOT_OPACITY = 0.35;
const DARK_DOT_OPACITY = 0.18;
const GRID_GAP = 36;
const POINTER_REACH = 180;
const NOTICEABILITY_MULTIPLIER = 1.4;
const POINTER_NOTICEABILITY_MULTIPLIER = 1.2;

export interface DotGridPointer {
  x: number;
  y: number;
}

export function shouldAnimateDotGrid(
  mouseDesktop: boolean,
  pointer: DotGridPointer | null,
  prefersReducedMotion: boolean,
  documentHidden: boolean,
) {
  return mouseDesktop && pointer !== null && !prefersReducedMotion && !documentHidden;
}

export function drawDotGridFrame(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  isDark: boolean,
  prefersReducedMotion = false,
  mouseDesktop = false,
  pointer: DotGridPointer | null = null,
) {
  context.clearRect(0, 0, width, height);
  if (mouseDesktop && pointer === null) return;

  const opacity = (isDark ? DARK_DOT_OPACITY : LIGHT_DOT_OPACITY) * NOTICEABILITY_MULTIPLIER;
  const rgb = isDark ? DARK_DOT_RGB : LIGHT_DOT_RGB;
  if (!mouseDesktop) context.fillStyle = `rgba(${rgb},${Number(opacity.toFixed(3))})`;

  for (let x = GRID_GAP / 2; x < width; x += GRID_GAP) {
    for (let y = GRID_GAP / 2; y < height; y += GRID_GAP) {
      const distance = pointer ? Math.hypot(x - pointer.x, y - pointer.y) : Infinity;
      const influence = mouseDesktop && pointer ? Math.max(0, 1 - distance / POINTER_REACH) : 0;
      if (mouseDesktop && influence === 0) continue;

      if (mouseDesktop) context.fillStyle = `rgba(${rgb},${Number((opacity * influence).toFixed(3))})`;
      const wave = influence > 0 ? 0.5 + Math.sin(time * 0.006 - distance * 0.035) * 0.5 : 0;
      const radius = prefersReducedMotion
        ? 1.5
        : mouseDesktop
          ? 1.5 + influence * (0.4 + wave * 1.2) * NOTICEABILITY_MULTIPLIER * POINTER_NOTICEABILITY_MULTIPLIER
          : Math.max(1.5 + Math.sin(time * 0.001 + x * 0.01 + y * 0.01) * 1.2 * NOTICEABILITY_MULTIPLIER, 0.3);
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
  }
}

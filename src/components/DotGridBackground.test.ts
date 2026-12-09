import { describe, expect, it, vi } from 'vitest';
import { drawDotGridFrame, shouldAnimateDotGrid } from './dotGridBackgroundCanvas';

function createContext() {
  const context = {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    fill: vi.fn(),
    fillStyle: '',
  };
  const fillStyles: string[] = [];
  context.fill.mockImplementation(() => fillStyles.push(context.fillStyle));
  return Object.assign(context, { fillStyles }) as unknown as CanvasRenderingContext2D & {
    arc: ReturnType<typeof vi.fn>;
    fillStyles: string[];
  };
}

describe('drawDotGridFrame', () => {
  it('draws the gallery #3 36px grid with smoothly pulsing dots', () => {
    const context = createContext();

    drawDotGridFrame(context, 73, 73, 0, false);

    expect(context.clearRect).toHaveBeenCalledWith(0, 0, 73, 73);
    expect(context.arc).toHaveBeenCalledTimes(4);
    expect(context.arc).toHaveBeenNthCalledWith(1, 18, 18, 1.5 + Math.sin(0.36) * 1.68, 0, Math.PI * 2);
    expect(context.fillStyle).toBe('rgba(42,42,40,0.49)');
  });

  it('adapts the dot color to dark theme while keeping the same geometry', () => {
    const context = createContext();

    drawDotGridFrame(context, 73, 73, 0, true);

    expect(context.arc).toHaveBeenCalledTimes(4);
    expect(context.fillStyle).toBe('rgba(242,243,243,0.252)');
  });

  it('draws a static grid when reduced motion is requested', () => {
    const context = createContext();

    drawDotGridFrame(context, 73, 73, 900, false, true);

    expect(context.arc.mock.calls.map(([, , radius]) => radius)).toEqual([1.5, 1.5, 1.5, 1.5]);
  });

  it('keeps the desktop background empty until the pointer enters the grid', () => {
    const idleContext = createContext();
    const activeContext = createContext();

    drawDotGridFrame(idleContext, 73, 73, 500, false, false, true);
    drawDotGridFrame(activeContext, 400, 400, 500, false, false, true, { x: 18, y: 18 });

    expect(idleContext.arc).not.toHaveBeenCalled();
    expect(idleContext.fill).not.toHaveBeenCalled();
    const drawnPoints = activeContext.arc.mock.calls.map(([x, y]) => ({ x, y }));
    expect(drawnPoints.length).toBeGreaterThan(0);
    expect(drawnPoints.every(({ x, y }) => Math.hypot(x - 18, y - 18) < 180)).toBe(true);
    expect(activeContext.arc.mock.calls[0][2]).toBeCloseTo(
      1.5 + (0.4 + (0.5 + Math.sin(3) * 0.5) * 1.2) * 1.4 * 1.2,
    );
    expect(activeContext.fillStyles[0]).toBe('rgba(42,42,40,0.49)');
    expect(Number(activeContext.fillStyles.at(-1)?.match(/,([\d.]+)\)$/)?.[1])).toBeLessThan(0.49);
  });
});

describe('shouldAnimateDotGrid', () => {
  it('keeps the touch-device grid static so it draws only once instead of repainting every frame', () => {
    expect(shouldAnimateDotGrid(false, null, false, false)).toBe(false);
  });

  it('animates only while a desktop pointer is active and motion is allowed', () => {
    expect(shouldAnimateDotGrid(true, { x: 20, y: 20 }, false, false)).toBe(true);
    expect(shouldAnimateDotGrid(true, null, false, false)).toBe(false);
    expect(shouldAnimateDotGrid(true, { x: 20, y: 20 }, true, false)).toBe(false);
    expect(shouldAnimateDotGrid(true, { x: 20, y: 20 }, false, true)).toBe(false);
  });
});

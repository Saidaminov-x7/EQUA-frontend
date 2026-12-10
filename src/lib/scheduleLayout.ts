import type { ScheduleBlock } from './scheduleApi';

export type PositionedScheduleBlock = ScheduleBlock & { laneIndex: number; laneCount: number };

const toMinutes = (value: string) => {
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
};

export function getScheduleBlockGeometry(startTime: string, endTime: string, pixelsPerHour: number) {
  const pixelsPerMinute = pixelsPerHour / 60;
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  return { top: start * pixelsPerMinute, height: Math.max(1, (end - start) * pixelsPerMinute) };
}

export function layoutScheduleBlocks(blocks: ScheduleBlock[]): PositionedScheduleBlock[] {
  const positioned: PositionedScheduleBlock[] = [];
  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek += 1) {
    const dayBlocks = blocks
      .filter((block) => block.dayOfWeek === dayOfWeek)
      .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.endTime.localeCompare(b.endTime));
    const laneEnds: number[] = [];
    const dayPositions: PositionedScheduleBlock[] = [];
    for (const block of dayBlocks) {
      const start = toMinutes(block.startTime);
      const end = toMinutes(block.endTime);
      let laneIndex = laneEnds.findIndex((laneEnd) => laneEnd <= start);
      if (laneIndex < 0) laneIndex = laneEnds.length;
      laneEnds[laneIndex] = end;
      dayPositions.push({ ...block, laneIndex, laneCount: 1 });
    }
    positioned.push(...dayPositions.map((block) => ({ ...block, laneCount: Math.max(laneEnds.length, 1) })));
  }
  return positioned;
}

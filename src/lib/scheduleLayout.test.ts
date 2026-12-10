import { describe, expect, it } from 'vitest';
import { getScheduleBlockGeometry, layoutScheduleBlocks } from './scheduleLayout';
import type { ScheduleBlock } from './scheduleApi';

const block = (id: string, dayOfWeek: number, startTime: string, endTime: string): ScheduleBlock => ({
  id, title: id, dayOfWeek, startTime, endTime, category: null, color: null,
});

describe('schedule layout', () => {
  it('positions midnight, late-night, and minute-level blocks across the whole day', () => {
    expect(getScheduleBlockGeometry('00:00', '00:30', 56)).toEqual({ top: 0, height: 28 });
    expect(getScheduleBlockGeometry('09:15', '09:45', 56)).toEqual({ top: 518, height: 28 });
    expect(getScheduleBlockGeometry('23:30', '23:59', 56)).toEqual({ top: 1316, height: 56 * 29 / 60 });
  });

  it('puts overlapping same-day blocks in separate lanes while reusing lanes for adjacent blocks', () => {
    const result = layoutScheduleBlocks([
      block('first', 0, '09:00', '11:00'),
      block('overlap', 0, '10:00', '12:00'),
      block('adjacent', 0, '12:00', '13:00'),
      block('next-day', 1, '09:00', '10:00'),
    ]);
    expect(result.filter((item) => item.dayOfWeek === 0).map(({ laneIndex, laneCount }) => ({ laneIndex, laneCount }))).toEqual([
      { laneIndex: 0, laneCount: 2 }, { laneIndex: 1, laneCount: 2 }, { laneIndex: 0, laneCount: 2 },
    ]);
    expect(result.find((item) => item.id === 'next-day')).toMatchObject({ laneIndex: 0, laneCount: 1 });
  });
});

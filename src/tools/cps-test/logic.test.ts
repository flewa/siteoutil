import { describe, expect, it } from 'vitest';
import { CpsRun, DURATIONS, TYPICAL, isDuration, parseBests, rate, updateBest } from './logic';

describe('CpsRun', () => {
  it('starts on the first hit and counts it', () => {
    const run = new CpsRun(5);
    expect(run.started).toBe(false);
    expect(run.hit(1000)).toBe(true);
    expect(run.started).toBe(true);
    expect(run.clicks).toBe(1);
  });

  it('refuses hits at or after the end', () => {
    const run = new CpsRun(1);
    run.hit(0);
    expect(run.hit(999)).toBe(true);
    expect(run.hit(1000)).toBe(false);
    expect(run.clicks).toBe(2);
    expect(run.isOver(999)).toBe(false);
    expect(run.isOver(1000)).toBe(true);
  });

  it('reports remaining time, the full duration before the start', () => {
    const run = new CpsRun(10);
    expect(run.remaining(123)).toBe(10000);
    run.hit(500);
    expect(run.remaining(3500)).toBe(7000);
    expect(run.remaining(99999)).toBe(0);
  });

  it('computes CPS over the full duration and buckets clicks per second', () => {
    const run = new CpsRun(5);
    const offsets = [0, 100, 200, 900, 1000, 1500, 2999, 4999];
    for (const t of offsets) run.hit(10000 + t);
    const r = run.result();
    expect(r.clicks).toBe(8);
    expect(r.cps).toBeCloseTo(1.6);
    expect(r.perSecond).toEqual([4, 2, 1, 0, 1]);
  });

  it('keeps live CPS sane right after the first click', () => {
    const run = new CpsRun(5);
    expect(run.liveCps(0)).toBe(0);
    run.hit(0);
    run.hit(50);
    expect(run.liveCps(60)).toBe(2);
    for (let t = 100; t < 2000; t += 100) run.hit(t);
    expect(run.liveCps(2000)).toBeCloseTo(21 / 2);
  });
});

describe('rate', () => {
  it('compares to the usual range of the duration', () => {
    expect(rate(5, 4)).toBe('below');
    expect(rate(5, 4.5)).toBe('within');
    expect(rate(5, 6.5)).toBe('within');
    expect(rate(5, 7)).toBe('above');
  });

  it('has a range for every duration', () => {
    for (const d of DURATIONS) {
      const [min, max] = TYPICAL[d];
      expect(min).toBeLessThan(max);
    }
  });
});

describe('bests', () => {
  it('ignores invalid stored data', () => {
    expect(parseBests(null)).toEqual({});
    expect(parseBests('not json')).toEqual({});
    expect(parseBests('[1,2]')).toEqual({});
    expect(parseBests('{"5":6.2,"7":9,"10":"x","30":-1,"60":null}')).toEqual({ 5: 6.2 });
  });

  it('records the first result, then only better ones', () => {
    let step = updateBest({}, 5, 6);
    expect(step.outcome).toBe('first');
    expect(step.bests).toEqual({ 5: 6 });
    step = updateBest(step.bests, 5, 5);
    expect(step.outcome).toBe('kept');
    expect(step.best).toBe(6);
    step = updateBest(step.bests, 5, 7.2);
    expect(step.outcome).toBe('new');
    expect(step.bests).toEqual({ 5: 7.2 });
  });

  it('never stores a zero result', () => {
    expect(updateBest({}, 1, 0)).toEqual({ bests: {}, outcome: 'kept', best: undefined });
  });

  it('validates durations', () => {
    expect(isDuration(5)).toBe(true);
    expect(isDuration(2)).toBe(false);
    expect(isDuration('5')).toBe(false);
  });
});

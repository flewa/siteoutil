import { describe, expect, it } from 'vitest';
import { MAX_DELAY_MS, MIN_DELAY_MS, parseBest, randomDelay, rate, stats, updateBest } from './logic';

describe('randomDelay', () => {
  it('stays between the minimum and the maximum', () => {
    expect(randomDelay(0)).toBe(MIN_DELAY_MS);
    expect(randomDelay(0.5)).toBe(3500);
    expect(randomDelay(0.99999)).toBeLessThanOrEqual(MAX_DELAY_MS);
    expect(randomDelay(-1)).toBe(MIN_DELAY_MS);
    expect(randomDelay(2)).toBe(MAX_DELAY_MS);
  });
});

describe('stats', () => {
  it('returns null without attempts', () => {
    expect(stats([])).toBeNull();
  });

  it('computes average, median, best and worst', () => {
    expect(stats([300, 250, 200, 400, 260])).toEqual({ average: 282, median: 260, best: 200, worst: 400 });
  });

  it('uses the middle pair for an even count', () => {
    expect(stats([200, 300])!.median).toBe(250);
  });

  it('rounds to the millisecond', () => {
    expect(stats([200.4, 200.4, 201.1])).toEqual({ average: 201, median: 200, best: 200, worst: 201 });
  });
});

describe('rate', () => {
  it('compares to the usual online range', () => {
    expect(rate(180)).toBe('faster');
    expect(rate(200)).toBe('within');
    expect(rate(300)).toBe('within');
    expect(rate(301)).toBe('slower');
  });
});

describe('best average', () => {
  it('ignores invalid stored values', () => {
    expect(parseBest(null)).toBeUndefined();
    expect(parseBest('abc')).toBeUndefined();
    expect(parseBest('-5')).toBeUndefined();
    expect(parseBest('0')).toBeUndefined();
    expect(parseBest('245')).toBe(245);
  });

  it('keeps the lowest average', () => {
    expect(updateBest(undefined, 280)).toEqual({ best: 280, outcome: 'first' });
    expect(updateBest(280, 300)).toEqual({ best: 280, outcome: 'kept' });
    expect(updateBest(280, 250)).toEqual({ best: 250, outcome: 'new' });
  });
});

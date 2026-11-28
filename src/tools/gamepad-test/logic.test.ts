import { describe, expect, it } from 'vitest';
import { buttonLabel, clampToCircle, detectFamily, measureDrift, standardButtonCount } from './logic';

describe('marque de la manette', () => {
  it.each([
    ['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'xbox'],
    ['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'playstation'],
    ['Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', 'playstation'],
    ['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'nintendo'],
    ['8BitDo SN30 Pro (Vendor: 2dc8 Product: 6001)', 'generic'],
  ])('%s → %s', (id, family) => {
    expect(detectFamily(id)).toBe(family);
  });

  it('nomme les boutons selon la marque', () => {
    expect(buttonLabel('xbox', 0)).toBe('A');
    expect(buttonLabel('playstation', 0)).toBe('✕');
    expect(buttonLabel('nintendo', 0)).toBe('B');
    expect(buttonLabel('xbox', 30)).toBe('B30');
  });

  it('compte le pavé tactile PlayStation, pas les boutons inexistants', () => {
    expect(standardButtonCount('playstation', 18)).toBe(18);
    expect(standardButtonCount('xbox', 17)).toBe(17);
    expect(standardButtonCount('xbox', 16)).toBe(16);
  });
});

describe('dérive', () => {
  it('ne voit aucune dérive sur un joystick centré', () => {
    expect(measureDrift([{ x: 0.01, y: -0.02 }, { x: 0, y: 0 }])).toEqual({ max: Math.hypot(0.01, -0.02), level: 'none', deadzone: 5 });
  });

  it('classe la dérive par paliers', () => {
    expect(measureDrift([{ x: 0.07, y: 0 }]).level).toBe('slight');
    expect(measureDrift([{ x: 0.1, y: 0.1 }]).level).toBe('noticeable');
    expect(measureDrift([{ x: 0, y: -0.35 }]).level).toBe('severe');
  });

  it('conseille une zone morte juste au-dessus de la dérive', () => {
    expect(measureDrift([{ x: 0.12, y: 0 }]).deadzone).toBe(14);
    expect(measureDrift([]).deadzone).toBe(2);
  });

  it('ramène une diagonale hors du cercle sur son bord', () => {
    const p = clampToCircle({ x: 1, y: 1 });
    expect(Math.hypot(p.x, p.y)).toBeCloseTo(1, 6);
    expect(clampToCircle({ x: 0.3, y: 0.2 })).toEqual({ x: 0.3, y: 0.2 });
  });
});

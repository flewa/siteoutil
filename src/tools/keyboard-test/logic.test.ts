import { describe, expect, it } from 'vitest';
import { CHATTER_MS, EscapeExit, KeyTracker, describeKey, keyPosition } from './logic';
import { CHAR_LABELS, HEIGHT, LAYOUT_IDS, PHYSICAL, WIDTH_COMPACT, WIDTH_FULL, guessLayout, keyCodes, keyRects, renderKeyboard } from './layout';

describe('KeyTracker', () => {
  it('marque une touche testée et compte les touches simultanées', () => {
    const t = new KeyTracker();
    expect(t.keydown('KeyA', 0)).toEqual({ firstTime: true, chatterMs: null });
    t.keydown('KeyS', 10);
    t.keydown('KeyD', 20);
    expect(t.maxSimultaneous).toBe(3);
    t.keyup('KeyA', 30);
    expect(t.down.has('KeyA')).toBe(false);
    expect(t.tested.has('KeyA')).toBe(true);
    expect(t.keydown('KeyA', 500).firstTime).toBe(false);
  });

  it('ignore la répétition automatique d’une touche maintenue', () => {
    const t = new KeyTracker();
    t.keydown('KeyA', 0);
    expect(t.keydown('KeyA', 30, true)).toEqual({ firstTime: false, chatterMs: null });
    expect(t.chatter.size).toBe(0);
  });

  it(`signale une double frappe sous ${CHATTER_MS} ms, pas au-delà`, () => {
    const t = new KeyTracker();
    t.keydown('KeyE', 0);
    t.keyup('KeyE', 80);
    expect(t.keydown('KeyE', 100).chatterMs).toBe(20);
    t.keyup('KeyE', 150);
    expect(t.keydown('KeyE', 150 + CHATTER_MS).chatterMs).toBeNull();
    expect(t.chatter.get('KeyE')).toBe(20);
  });

  it('compte une touche qui n’envoie que le relâchement (Impr. écran)', () => {
    const t = new KeyTracker();
    t.keyup('PrintScreen', 0);
    expect(t.tested.has('PrintScreen')).toBe(true);
  });

  it('relâche tout quand la fenêtre perd le focus, et se réinitialise', () => {
    const t = new KeyTracker();
    t.keydown('AltLeft', 0);
    t.keydown('Tab', 5);
    expect(t.releaseAll().sort()).toEqual(['AltLeft', 'Tab']);
    t.reset();
    expect(t.tested.size + t.maxSimultaneous).toBe(0);
  });

  it('compte les touches testées parmi celles affichées', () => {
    const t = new KeyTracker();
    t.keydown('KeyA', 0);
    t.keydown('Numpad1', 0);
    expect(t.testedAmong(['KeyA', 'KeyB'])).toBe(1);
  });
});

describe('EscapeExit', () => {
  it('sort après 3 Échap rapides seulement', () => {
    const e = new EscapeExit();
    expect(e.press(0)).toBe(false);
    expect(e.press(400)).toBe(false);
    expect(e.press(800)).toBe(true);
    expect(e.press(5000)).toBe(false);
    expect(e.press(7000)).toBe(false); // trop lent
    expect(e.press(9000)).toBe(false);
  });
});

describe('aides', () => {
  it('décrit la position et le caractère', () => {
    expect(keyPosition(2)).toBe('right');
    expect(keyPosition(3)).toBe('numpad');
    expect(describeKey(' ', { space: 'Space', dead: 'Dead key' })).toBe('Space');
    expect(describeKey('Dead', { space: 'Space', dead: 'Dead key' })).toBe('Dead key');
  });
});

describe('géométrie du clavier', () => {
  for (const physical of ['ansi', 'iso'] as const) {
    it(`${physical} : aucune touche ne se chevauche ni ne dépasse`, () => {
      const rects = keyRects(physical);
      for (const k of rects) {
        expect(k.x + k.w, k.code).toBeLessThanOrEqual(WIDTH_FULL + 1e-9);
        expect(k.y + k.h, k.code).toBeLessThanOrEqual(HEIGHT + 1e-9);
        if (!k.numpad) expect(k.x + k.w, k.code).toBeLessThanOrEqual(WIDTH_COMPACT + 1e-9);
      }
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i]!;
          const b = rects[j]!;
          const overlap = a.x < b.x + b.w - 1e-9 && b.x < a.x + a.w - 1e-9 && a.y < b.y + b.h - 1e-9 && b.y < a.y + a.h - 1e-9;
          expect(overlap, `${a.code} / ${b.code}`).toBe(false);
        }
      }
    });
  }

  it('compte 104 touches en ANSI et 105 en ISO, pavé numérique compris', () => {
    expect(keyCodes('ansi', true)).toHaveLength(104);
    expect(keyCodes('iso', true)).toHaveLength(105);
    expect(keyCodes('iso', false)).toHaveLength(88);
  });

  it('a un libellé pour chaque touche de caractère dans chaque disposition', () => {
    for (const id of LAYOUT_IDS) {
      const codes = keyCodes(PHYSICAL[id], false).filter((c) => /^(Key|Digit)|Minus|Equal|Bracket|Backslash|Semicolon|Quote|Comma|Period|Slash|Backquote/.test(c));
      for (const c of codes) expect(CHAR_LABELS[id][c], `${id} ${c}`).toBeTruthy();
    }
  });

  it('produit une touche HTML par rectangle, sans pavé numérique si demandé', () => {
    const html = renderKeyboard({ layout: 'fr', names: {} }, false);
    expect(html.match(/class="kb-key/g)).toHaveLength(keyRects('iso').filter((k) => !k.numpad).length);
    expect(html).toContain('data-code="KeyQ"');
    expect(html).not.toContain('Numpad1');
  });
});

describe('guessLayout', () => {
  const map = (entries: [string, string][]) => new Map(entries);
  it('lit la carte du système', () => {
    expect(guessLayout(map([['KeyQ', 'a']]), 'en-US')).toBe('fr');
    expect(guessLayout(map([['KeyQ', 'q'], ['KeyY', 'z']]), 'en-US')).toBe('de');
    expect(guessLayout(map([['KeyQ', 'q'], ['Backslash', '#']]), 'fr-FR')).toBe('uk');
    expect(guessLayout(map([['KeyQ', 'q'], ['Backslash', '\\']]), 'fr-FR')).toBe('us');
  });
  it('se rabat sur la langue du navigateur', () => {
    expect(guessLayout(null, 'fr-CA')).toBe('fr');
    expect(guessLayout(null, 'de-AT')).toBe('de');
    expect(guessLayout(null, 'en-GB')).toBe('uk');
    expect(guessLayout(null, 'es-ES')).toBe('us');
  });
});

import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import { STYLES, coverage, stylize, type Style } from './logic';

const TEXT_KEY = 'fancy-text:text';

/** Copie dans le presse-papiers, avec repli pour les navigateurs qui refusent l'API. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

export function initFancyText(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const fmt = (key: string, vars: Record<string, string> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
  const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const textarea = root.querySelector<HTMLTextAreaElement>('[data-ft-text]')!;

  const rows = STYLES.map((style) => {
    const el = root.querySelector<HTMLElement>(`[data-style="${style}"]`)!;
    return {
      style,
      el,
      out: el.querySelector<HTMLElement>('[data-ft-out]')!,
      partial: el.querySelector<HTMLElement>('[data-ft-partial]')!,
      label: el.querySelector<HTMLElement>('[data-ft-copy-label]')!,
      button: el.querySelector<HTMLButtonElement>('[data-ft-copy]')!,
    };
  });

  function render() {
    const value = textarea.value;
    const source = value.trim() ? value : str.sample!;
    for (const row of rows) {
      row.out.textContent = stylize(source, row.style);
      row.out.classList.toggle('is-sample', !value.trim());
      row.partial.hidden = coverage(source, row.style) >= 1;
    }
  }

  let queued = false;
  let saveTimer = 0;
  textarea.addEventListener('input', () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        render();
      });
    }
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => writeStored(TEXT_KEY, textarea.value), 400);
  });

  const timers = new Map<Style, number>();
  for (const row of rows) {
    row.button.addEventListener('click', async () => {
      const value = textarea.value.trim() ? textarea.value : str.sample!;
      const name = str[`style.${row.style}`]!;
      if (!(await copyText(stylize(value, row.style)))) {
        announce(str.copyFailed!);
        return;
      }
      row.label.textContent = str.copied!;
      row.el.classList.add('is-copied');
      announce(capitalize(fmt('announceCopied', { style: name })));
      clearTimeout(timers.get(row.style));
      timers.set(
        row.style,
        window.setTimeout(() => {
          row.label.textContent = str.copy!;
          row.el.classList.remove('is-copied');
        }, 2000),
      );
    });
  }

  textarea.value = readStored(TEXT_KEY) ?? '';
  render();
}

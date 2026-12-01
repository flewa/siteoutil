import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import { LIMITS } from './limits';
import { countHashtags, smsInfo, stats, xLength } from './logic';

const TEXT_KEY = 'word-counter:text';

export function initWordCounter(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const locale = root.dataset.locale ?? 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const nf = new Intl.NumberFormat(locale);
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const textarea = $<HTMLTextAreaElement>('[data-wc-text]');
  const notice = $('[data-wc-notice]');
  const statEls = Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-wc-stat]')].map((el) => [el.dataset.wcStat!, el]));
  const rows = LIMITS.map((limit) => {
    const el = $(`[data-wc-limit="${limit.id}"]`);
    return {
      limit,
      el,
      usage: el.querySelector<HTMLElement>('[data-wc-usage]')!,
      status: el.querySelector<HTMLElement>('[data-wc-status]')!,
      bar: el.querySelector<HTMLElement>('[data-wc-bar]')!,
    };
  });

  const duration = (seconds: number) =>
    seconds < 60 ? fmt('seconds', { s: seconds }) : fmt('minutes', { m: Math.floor(seconds / 60), s: seconds % 60 });

  function render() {
    const text = textarea.value;
    const s = stats(text);
    statEls.words!.textContent = nf.format(s.words);
    statEls.characters!.textContent = nf.format(s.characters);
    statEls.charactersNoSpaces!.textContent = nf.format(s.charactersNoSpaces);
    statEls.sentences!.textContent = nf.format(s.sentences);
    statEls.paragraphs!.textContent = nf.format(s.paragraphs);
    statEls.reading!.textContent = duration(s.readingSeconds);
    statEls.speaking!.textContent = duration(s.speakingSeconds);

    // Les comptages coûteux ne sont faits qu'une fois par rendu.
    const x = xLength(text);
    const hashtags = countHashtags(text);
    const sms = smsInfo(text);
    for (const { limit, el, usage, status, bar } of rows) {
      let used: number;
      let max = limit.max;
      let statusText = '';
      if (limit.kind === 'sms') {
        used = sms.length;
        max = sms.single;
        if (sms.messages > 0) statusText = fmt('smsCount', { n: sms.messages });
        if (sms.encoding === 'unicode' && used > 0) statusText += `${statusText ? ' · ' : ''}${str.smsUnicode}`;
      } else {
        used = limit.kind === 'x' ? x : limit.kind === 'hashtags' ? hashtags : s.characters;
        if (used > max) statusText = limit.approx ? str.overApprox! : fmt('over', { n: nf.format(used - max) });
        else if (used > 0) statusText = fmt('left', { n: nf.format(max - used) });
      }
      const over = limit.kind !== 'sms' && used > max;
      usage.textContent = fmt('usage', { used: nf.format(used), max: `${limit.approx ? '≈ ' : ''}${nf.format(max)}` });
      status.textContent = statusText;
      el.classList.toggle('is-over', over);
      bar.style.width = `${Math.min(100, max ? (used / max) * 100 : 0)}%`;
    }
  }

  let queued = false;
  let saveTimer = 0;
  textarea.addEventListener('input', () => {
    notice.hidden = true;
    // Un rendu par image, même en collant un long texte ou en tapant vite.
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

  /* ---------------- Effacer, avec annulation ---------------- */
  let lastCleared = '';
  $('[data-wc-clear]').addEventListener('click', () => {
    if (!textarea.value) {
      textarea.focus();
      return;
    }
    lastCleared = textarea.value;
    textarea.value = '';
    writeStored(TEXT_KEY, '');
    render();
    notice.hidden = false;
    $('[data-wc-undo]').focus();
    announce(str.cleared!);
  });
  $('[data-wc-undo]').addEventListener('click', () => {
    textarea.value = lastCleared;
    writeStored(TEXT_KEY, lastCleared);
    notice.hidden = true;
    render();
    textarea.focus();
  });

  textarea.value = readStored(TEXT_KEY) ?? '';
  render();
}

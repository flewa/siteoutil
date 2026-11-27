import { announce } from '~/lib/client/announce';
import { downloadBlob } from '~/lib/client/download';
import {
  colorWarning,
  emailPayload,
  encodeMatrix,
  isEmail,
  LOGO_RATIO,
  normalizeUrl,
  renderSvg,
  smsPayload,
  vcardPayload,
  wifiPayload,
  clearLogoArea,
  cleanPhone,
  type Ecc,
  type Matrix,
  type WifiSecurity,
} from './logic';

type ContentType = 'url' | 'text' | 'wifi' | 'email' | 'sms' | 'vcard';

interface Logo {
  href: string;
  image: HTMLImageElement;
}

interface Current {
  matrix: Matrix;
  fg: string;
  bg: string;
  margin: number;
  label: string;
}

const STYLE_KEY = 'qr-style';
const LOGO_MAX_PX = 512;

export function initQrTool(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));

  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const form = $<HTMLFormElement>('[data-qr-form]');
  const field = <T extends HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement = HTMLInputElement>(name: string) =>
    root.querySelector<T>(`[name="${name}"]`)!;

  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  const result = $('[data-result]');
  const preview = $('[data-qr-preview]');
  const warn = $('[data-qr-warn]');
  const error = $('[data-qr-error]');
  const copyBtn = $<HTMLButtonElement>('[data-qr-copy]');
  const eccSelect = field<HTMLSelectElement>('ecc');
  const eccLogoNote = $('[data-qr-ecc-logo]');
  const logoInput = $<HTMLInputElement>('[data-qr-logo-input]');
  const logoThumb = $<HTMLImageElement>('[data-qr-logo-thumb]');
  const logoRemove = $<HTMLButtonElement>('[data-qr-logo-remove]');
  const logoError = $('[data-qr-logo-error]');

  let type: ContentType = 'url';
  let logo: Logo | null = null;
  let current: Current | null = null;
  /** Champs que l'utilisateur a quittés au moins une fois : on n'affiche leurs erreurs qu'ensuite. */
  const touched = new Set<string>();

  /* ---------------- Réglages mémorisés ---------------- */
  try {
    const saved = JSON.parse(localStorage.getItem(STYLE_KEY) ?? 'null') as Record<string, string> | null;
    if (saved) {
      for (const name of ['fg', 'bg', 'size', 'margin', 'ecc']) {
        const el = field(name);
        if (el && saved[name]) el.value = saved[name];
      }
    }
  } catch {}

  const saveStyle = () => {
    try {
      const data = Object.fromEntries(['fg', 'bg', 'size', 'margin', 'ecc'].map((n) => [n, field(n).value]));
      localStorage.setItem(STYLE_KEY, JSON.stringify(data));
    } catch {}
  };

  /* ---------------- Onglets (motif ARIA « tabs », activation automatique) ---------------- */
  const selectTab = (tab: HTMLButtonElement, focus = true) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    }
    type = tab.dataset.type as ContentType;
    for (const p of panels) p.hidden = p.dataset.panel !== type;
    if (focus) tab.focus();
    update();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      const last = tabs.length - 1;
      const next = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      selectTab(tabs[next]!);
    });
  });

  /* ---------------- Contenu → texte encodé ---------------- */
  const val = (name: string) => field(name).value;

  const setFieldError = (name: string, message: string) => {
    const el = field(name);
    const box = root.querySelector<HTMLElement>(`[data-error-for="${name}"]`);
    const show = Boolean(message) && touched.has(name);
    if (box) setText(box, show ? message : '');
    el.setAttribute('aria-invalid', String(show));
  };

  /** Retourne le texte à encoder et un libellé lisible, ou null s'il manque quelque chose. */
  const readContent = (): { payload: string; label: string } | null => {
    switch (type) {
      case 'url': {
        const r = normalizeUrl(val('url'));
        setFieldError('url', r && !r.ok ? str['url.error']! : '');
        return r?.ok ? { payload: r.value, label: r.value } : null;
      }
      case 'text': {
        const text = val('text');
        return text.trim() ? { payload: text, label: text.slice(0, 80) } : null;
      }
      case 'wifi': {
        const security = val('security') as WifiSecurity;
        root.querySelector<HTMLElement>('[data-wifi-password]')!.hidden = security === 'nopass';
        const ssid = val('ssid');
        const payload = wifiPayload({
          ssid,
          password: val('wifiPassword'),
          security,
          hidden: (field('hidden') as HTMLInputElement).checked,
        });
        return payload ? { payload, label: `${str['type.wifi']} ${ssid}` } : null;
      }
      case 'email': {
        const to = val('emailTo').trim();
        setFieldError('emailTo', to && !isEmail(to) ? str['email.toError']! : '');
        const payload = emailPayload({ to, subject: val('emailSubject'), body: val('emailBody') });
        return payload ? { payload, label: to } : null;
      }
      case 'sms': {
        const phone = val('smsPhone');
        const payload = smsPayload({ phone, message: val('smsMessage') });
        setFieldError('smsPhone', phone.trim() && !payload ? str['sms.phoneError']! : '');
        return payload ? { payload, label: cleanPhone(phone) } : null;
      }
      case 'vcard': {
        const contact = {
          firstName: val('firstName'),
          lastName: val('lastName'),
          phone: val('phone'),
          email: val('email'),
          org: val('org'),
          url: val('website'),
        };
        const payload = vcardPayload(contact);
        const name = [contact.firstName, contact.lastName].filter(Boolean).join(' ') || contact.email || contact.phone;
        return payload ? { payload, label: name } : null;
      }
    }
  };

  const readStyle = () => {
    const margin = Math.min(10, Math.max(0, Math.round(Number(val('margin')) || 0)));
    const ecc = (logo ? 'H' : val('ecc')) as Ecc;
    return { fg: val('fg'), bg: val('bg'), margin, ecc };
  };

  /* ---------------- Rendu ---------------- */
  // Regroupe les événements d'une même frappe (input + change…) en un seul rendu.
  let scheduled = false;
  function update() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      render();
    });
  }

  // Ne réécrire un message que s'il change : sinon les lecteurs d'écran le relisent à chaque frappe.
  const setText = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };

  function render() {
    const style = readStyle();
    const w = colorWarning(style.fg, style.bg);
    setText(warn, w ? str[w === 'inverted' ? 'warn.inverted' : 'warn.lowContrast']! : '');

    const content = readContent();
    let message = '';
    current = null;
    if (content) {
      const encoded = encodeMatrix(content.payload, style.ecc);
      if (encoded.ok) {
        current = { matrix: encoded.matrix, fg: style.fg, bg: style.bg, margin: style.margin, label: content.label };
      } else {
        message = fmt('error.tooLong', { count: encoded.over });
      }
    }
    setText(error, message);

    result.classList.toggle('has-result', current !== null);
    if (current) {
      preview.innerHTML = renderSvg(current.matrix, { ...current, logo: logo && { href: logo.href } });
      preview.querySelector('svg')?.setAttribute('aria-hidden', 'true');
      preview.setAttribute('role', 'img');
      preview.setAttribute('aria-label', fmt('preview.alt', { content: current.label }));
    } else {
      preview.innerHTML = '';
      preview.removeAttribute('role');
      preview.removeAttribute('aria-label');
    }
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('focusout', (e) => {
    const name = (e.target as HTMLInputElement).name;
    if (name && !touched.has(name)) {
      touched.add(name);
      update();
    }
  });

  const styleBox = root.querySelector('.qr__style')!;
  styleBox.addEventListener('input', () => {
    saveStyle();
    update();
  });
  styleBox.addEventListener('change', () => {
    saveStyle();
    update();
  });

  $('[data-qr-swap]').addEventListener('click', () => {
    const fg = field('fg');
    const bg = field('bg');
    [fg.value, bg.value] = [bg.value, fg.value];
    saveStyle();
    update();
  });

  /* ---------------- Logo ---------------- */
  const setLogo = (next: Logo | null) => {
    logo = next;
    logoThumb.hidden = !next;
    logoRemove.hidden = !next;
    if (next) logoThumb.src = next.href;
    eccSelect.disabled = Boolean(next);
    eccLogoNote.hidden = !next;
    if (next) eccSelect.value = 'H';
    update();
  };

  logoInput.addEventListener('change', async () => {
    const file = logoInput.files?.[0];
    logoInput.value = '';
    if (!file) return;
    logoError.textContent = '';
    try {
      setLogo(await loadLogo(file));
    } catch {
      logoError.textContent = str['style.logoError']!;
    }
  });

  logoRemove.addEventListener('click', () => {
    setLogo(null);
    try {
      eccSelect.value = (JSON.parse(localStorage.getItem(STYLE_KEY) ?? '{}') as { ecc?: string }).ecc ?? 'M';
    } catch {
      eccSelect.value = 'M';
    }
    update();
    logoInput.focus();
  });

  /* ---------------- Export ---------------- */
  const svgFile = () =>
    current &&
    new Blob([renderSvg(current.matrix, { ...current, logo: logo && { href: logo.href } }, current.label)], {
      type: 'image/svg+xml',
    });

  const pngFile = (): Promise<Blob> | null => {
    if (!current) return null;
    return renderPng(current, Number(val('size')) || 1024, logo);
  };

  $('[data-qr-svg]').addEventListener('click', () => {
    const blob = svgFile();
    if (blob) downloadBlob(blob, `${str.fileName}.svg`);
  });

  const pngBtn = $<HTMLButtonElement>('[data-qr-png]');
  pngBtn.addEventListener('click', async () => {
    // Un PNG de 4096 px peut prendre une seconde : le bouton montre qu'il travaille.
    // aria-disabled (et non disabled) pour que le bouton garde le focus clavier.
    if (pngBtn.getAttribute('aria-disabled') === 'true') return;
    pngBtn.setAttribute('aria-disabled', 'true');
    pngBtn.setAttribute('aria-busy', 'true');
    try {
      const blob = await pngFile();
      if (blob) downloadBlob(blob, `${str.fileName}.png`);
    } finally {
      pngBtn.removeAttribute('aria-disabled');
      pngBtn.removeAttribute('aria-busy');
    }
  });

  const canCopy = typeof ClipboardItem !== 'undefined' && Boolean(navigator.clipboard?.write);
  copyBtn.hidden = !canCopy;
  const copyLabel = copyBtn.querySelector('span')!;
  const copyText = copyLabel.textContent ?? '';
  let copyTimer = 0;
  copyBtn.addEventListener('click', async () => {
    const blob = pngFile();
    if (!blob) return;
    try {
      // Safari exige que le ClipboardItem soit créé pendant le clic : on lui passe la promesse.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      copyLabel.textContent = str.copied!;
      announce(str.copiedAnnounce!);
      clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => (copyLabel.textContent = copyText), 2000);
    } catch {
      error.textContent = str.copyError!;
    }
  });

  update();
}

/* ---------------- Utilitaires de rendu ---------------- */

async function loadLogo(file: File): Promise<Logo> {
  const original = await readAsDataUrl(file);
  const image = await loadImage(original);
  // SVG : on garde le vectoriel. Sinon on réduit pour garder des fichiers légers.
  if (file.type === 'image/svg+xml') return { href: original, image };
  const scale = Math.min(1, LOGO_MAX_PX / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  const href = canvas.toDataURL('image/png');
  return { href, image: await loadImage(href) };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => (img.naturalWidth ? resolve(img) : reject(new Error('empty image')));
    img.onerror = () => reject(new Error('unreadable image'));
    img.src = src;
  });
}

function renderPng(c: Current, size: number, logo: Logo | null): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const n = c.matrix.length;
  const total = n + c.margin * 2;
  const unit = size / total;
  const matrix = logo ? clearLogoArea(c.matrix) : c.matrix;

  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = c.fg;
  // Bords arrondis au pixel près : modules nets, sans liseré entre eux.
  const edge = (i: number) => Math.round((i + c.margin) * unit);
  matrix.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) ctx.fillRect(edge(x), edge(y), edge(x + 1) - edge(x), edge(y + 1) - edge(y));
    }),
  );

  if (logo) {
    const box = n * LOGO_RATIO * unit;
    const { naturalWidth: w, naturalHeight: h } = logo.image;
    const k = Math.min(box / w, box / h);
    ctx.drawImage(logo.image, (size - w * k) / 2, (size - h * k) / 2, w * k, h * k);
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png'),
  );
}

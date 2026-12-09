// Shared editor layout for every tool page: the editor fills the screen under the site header, the two
// sides can be resized by dragging the line between them, and every code box gets line numbers and a
// highlighted current line. The textareas stay plain textareas, so typing, undo and screen readers work as usual.

/** Keep --head-h equal to the sticky header's height, so the editor fills exactly the rest of the screen. */
export function fitToScreen() {
  const head = document.querySelector('.site-head');
  if (!head) return;
  new ResizeObserver(() => document.documentElement.style.setProperty('--head-h', `${head.offsetHeight}px`)).observe(head);
}

/**
 * Put a drag handle between the first two children of `box` (a two-column grid that uses --split).
 * Drag it, or focus it and use the arrow keys; double-click or Enter returns to 50/50. Remembered per page.
 */
export function splitter(box, key) {
  const first = box.children[0];
  if (!first || box.querySelector(':scope > .gutter')) return;
  const g = document.createElement('div');
  g.className = 'gutter';
  g.tabIndex = 0;
  g.setAttribute('role', 'separator');
  g.setAttribute('aria-orientation', 'vertical');
  g.setAttribute('aria-label', 'Resize the two sides');
  g.setAttribute('aria-valuemin', '20');
  g.setAttribute('aria-valuemax', '80');
  first.after(g);
  const KEY = `${key}:split`;
  const set = (pct, save) => {
    pct = Math.round(Math.min(80, Math.max(20, pct)) * 10) / 10;
    box.style.setProperty('--split', `${pct}%`);
    g.setAttribute('aria-valuenow', String(Math.round(pct)));
    if (save) { try { localStorage.setItem(KEY, String(pct)); } catch {} }
  };
  let saved = NaN;
  try { saved = parseFloat(localStorage.getItem(KEY)); } catch {}
  set(Number.isFinite(saved) ? saved : 50, false);
  const at = (x) => { const r = box.getBoundingClientRect(); return ((x - r.left) / r.width) * 100; };
  g.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    g.setPointerCapture(e.pointerId);
    g.classList.add('dragging');
    box.classList.add('resizing');
  });
  g.addEventListener('pointermove', (e) => { if (g.hasPointerCapture(e.pointerId)) set(at(e.clientX), false); });
  const end = (e) => {
    if (!g.classList.contains('dragging')) return;
    g.classList.remove('dragging');
    box.classList.remove('resizing');
    set(at(e.clientX), true);
  };
  g.addEventListener('pointerup', end);
  g.addEventListener('pointercancel', end);
  g.addEventListener('dblclick', () => set(50, true));
  g.addEventListener('keydown', (e) => {
    const now = parseFloat(box.style.getPropertyValue('--split')) || 50;
    const step = e.shiftKey ? 10 : 2;
    const next = { ArrowLeft: now - step, ArrowRight: now + step, Home: 20, End: 80, Enter: 50 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    set(next, true);
  });
}

/**
 * Line numbers and a current-line bar for a textarea that does not wrap lines (white-space: pre).
 * Works when the page's own scripts set .value directly, not only when someone types.
 */
export function lineNumbers(ta) {
  if (ta.parentElement?.classList.contains('code')) return;
  const box = document.createElement('div');
  box.className = 'code';
  const nums = document.createElement('div');
  nums.className = 'code-nums';
  nums.setAttribute('aria-hidden', 'true');
  const bar = document.createElement('div');
  bar.className = 'code-cur';
  bar.setAttribute('aria-hidden', 'true');
  ta.before(box);
  box.append(bar, ta, nums);

  let count = 0;
  const metrics = () => {
    const cs = getComputedStyle(ta);
    return { lh: parseFloat(cs.lineHeight) || 22, top: parseFloat(cs.paddingTop) || 0 };
  };
  const place = () => {
    nums.style.transform = `translateY(${-ta.scrollTop}px)`;
    if (document.activeElement !== ta) { bar.hidden = true; return; }
    const { lh, top } = metrics();
    const line = ta.value.slice(0, ta.selectionStart).split('\n').length - 1;
    bar.hidden = false;
    bar.style.height = `${lh}px`;
    bar.style.transform = `translateY(${top + line * lh - ta.scrollTop}px)`;
  };
  const draw = () => {
    const n = ta.value.split('\n').length;
    if (n !== count) {
      count = n;
      let s = '';
      for (let i = 1; i <= n; i++) s += `${i}\n`;
      nums.textContent = s;
      box.style.setProperty('--digits', String(Math.max(2, String(n).length)));
    }
    place();
  };
  // Scripts fill these boxes by setting .value, which fires no event; redraw when that happens too.
  const proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
  Object.defineProperty(ta, 'value', {
    configurable: true,
    get() { return proto.get.call(this); },
    set(v) { proto.set.call(this, v); queueMicrotask(draw); },
  });
  ta.addEventListener('input', draw);
  ta.addEventListener('scroll', place, { passive: true });
  ta.addEventListener('focus', place);
  ta.addEventListener('blur', place);
  document.addEventListener('selectionchange', () => { if (document.activeElement === ta) place(); });
  draw();
}

/**
 * Full screen for the preview. Uses the browser's real full screen where it exists (Esc leaves it); where it
 * doesn't (iPhone Safari), the preview covers the page instead, with the same Exit button.
 * The preview's iframe is replaced on every run, so the stage around it is what goes full screen.
 */
export function previewFullscreen(root) {
  const stage = root.querySelector('[data-stage]');
  const btn = root.querySelector('[data-fullscreen]');
  if (!stage || !btn) return;
  const exitBtn = stage.querySelector('[data-exit-full]');
  const isOn = () => document.fullscreenElement === stage || stage.classList.contains('is-max');
  const sync = () => {
    const on = isOn();
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? 'Exit full screen' : 'Full screen';
  };
  const cover = (on) => {
    stage.classList.toggle('is-max', on);
    document.documentElement.classList.toggle('stage-max', on);
    sync();
  };
  const enter = async () => {
    if (document.fullscreenEnabled && stage.requestFullscreen) {
      try { await stage.requestFullscreen({ navigationUI: 'hide' }); return; } catch {}
    }
    cover(true);
    exitBtn.focus();
  };
  const exit = async () => {
    if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch {} }
    cover(false);
    btn.focus();
  };
  btn.addEventListener('click', () => (isOn() ? exit() : enter()));
  exitBtn.addEventListener('click', exit);
  document.addEventListener('fullscreenchange', sync);
  // Esc for the cover fallback (real full screen handles Esc itself).
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && stage.classList.contains('is-max')) exit(); });
}

/** Everything at once for a tool page. */
export function setupLayout(root, key) {
  fitToScreen();
  root.querySelectorAll('textarea').forEach(lineNumbers);
  root.querySelectorAll('[data-split]').forEach((box) => splitter(box, key));
  previewFullscreen(root);
}

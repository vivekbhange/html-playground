// The playground page: three editors, a sandboxed preview (see preview.js) and a console.
import { createPreview, consoleView } from './preview.js';
import { encode, decode, LONG_LINK } from '../lib/share.js';
import { standalone, splitDocument } from '../lib/frame-doc.js';
import { SAMPLE } from '../data/site.js';
import { setupLayout } from './layout.js';

const root = document.querySelector('[data-playground]');
if (root) { setupLayout(root, 'html-playground:play'); init(root); }

function init(root) {
  const $ = (s) => root.querySelector(s);
  const editors = Object.fromEntries([...root.querySelectorAll('[data-code]')].map((t) => [t.dataset.code, t]));
  const tabs = [...root.querySelectorAll('[role=tab]')];
  const panes = $('.panes');
  const banner = $('[data-banner]');
  const savedEl = $('[data-saved]');
  const announcer = $('[data-announce]');
  const autorun = $('[data-autorun]');
  const netBox = $('[data-network]');
  const KEY = 'html-playground:draft';
  let saveDraft = true;
  let armed = true; // false until the person presses Run, for shared links

  const cons = consoleView($('[data-console-list]'));
  const preview = createPreview($('[data-frame-host]'), { onConsole: (level, text) => cons.add(level, text), onRun: () => cons.clear() });

  const announce = (msg) => { announcer.textContent = ''; setTimeout(() => { announcer.textContent = msg; }, 100); };
  const flash = (btn, text) => { const old = btn.textContent; btn.textContent = text; setTimeout(() => { btn.textContent = old; }, 1600); announce(text); };
  const state = () => ({ html: editors.html.value, css: editors.css.value, js: editors.js.value });
  const fill = (s) => { editors.html.value = s.html ?? ''; editors.css.value = s.css ?? ''; editors.js.value = s.js ?? ''; };
  const store = {
    get() { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : null; } catch { return null; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } },
  };

  // ---- starting code: a share link (not run until asked), else the draft, else the example ----
  const shared = location.hash.includes('code=') ? decode(location.hash) : null;
  if (shared) {
    fill(shared);
    saveDraft = false;
    armed = false;
    banner.hidden = false;
    banner.textContent = 'You opened shared code. It has not run yet: read it, then press Run. Your own draft is untouched; edits here are not saved over it.';
    history.replaceState(null, '', location.pathname);
  } else {
    fill(store.get() ?? SAMPLE);
  }

  // ---- running ----
  const run = () => { armed = true; preview.run(state()); };
  let timer;
  function changed() {
    if (saveDraft) {
      clearTimeout(timer);
      timer = setTimeout(() => { savedEl.textContent = store.set(state()) ? 'Draft saved on this device' : ''; }, 400);
    }
    if (autorun.checked && armed) {
      clearTimeout(changed.t);
      changed.t = setTimeout(() => preview.run(state()), 600);
    }
  }
  Object.values(editors).forEach((t) => t.addEventListener('input', changed));
  if (armed) preview.run(state());

  netBox.addEventListener('change', () => {
    preview.setNetwork(netBox.checked);
    $('[data-net-state]').textContent = netBox.checked ? 'on' : 'off';
    announce(netBox.checked ? 'Network on: the preview can load from other sites.' : 'Network off.');
    if (armed) preview.run(state());
  });

  // ---- tabs (arrow keys move between them) ----
  function select(tab) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      editors[t.dataset.lang].hidden = !on;
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { select(t); editors[t.dataset.lang].focus(); });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const next = tabs[(i + d + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  // ---- layout ----
  const setView = (v) => {
    panes.dataset.viewMode = v;
    root.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  };
  root.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
  if (matchMedia('(max-width: 760px)').matches) setView('write');

  // ---- files ----
  const save = (blob, name) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  async function openFile(file) {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { announce('That file is over 3 MB, which is too big for the playground.'); return; }
    fill(splitDocument(await file.text()));
    select(tabs[0]);
    changed();
    announce(`Opened ${file.name}.`);
  }
  $('#open-file').addEventListener('change', (e) => { openFile(e.target.files[0]); e.target.value = ''; });
  document.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', (e) => { const f = e.dataTransfer?.files?.[0]; if (f) { e.preventDefault(); openFile(f); } });

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'run') { banner.hidden = true; run(); announce('Running.'); }
    if (act === 'stop') { preview.stop(); announce('Stopped.'); }
    if (act === 'clear-console') cons.clear();
    if (act === 'toggle-console') {
      const box = $('[data-console]');
      const collapsed = box.dataset.collapsed !== 'true';
      box.dataset.collapsed = String(collapsed);
      btn.textContent = collapsed ? 'Show' : 'Hide';
      btn.setAttribute('aria-expanded', String(!collapsed));
    }
    if (act === 'download') {
      const title = (editors.html.value.match(/<h1[^>]*>([^<]{1,80})/i)?.[1] || 'Playground').trim();
      save(new Blob([standalone(state(), title)], { type: 'text/html;charset=utf-8' }), `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'playground'}.html`);
    }
    if (act === 'share') {
      const url = `${location.origin}/#code=${encode(state())}`;
      try {
        await navigator.clipboard.writeText(url);
        flash(btn, url.length > LONG_LINK ? 'Copied (long link)' : 'Link copied');
        if (url.length > LONG_LINK) {
          banner.hidden = false;
          banner.textContent = `This link is ${url.length.toLocaleString()} characters long. Some chat apps cut long links short; send the .html file instead.`;
        }
      } catch { flash(btn, 'Copy failed'); }
    }
    if (act === 'sample') {
      fill(SAMPLE);
      select(tabs[0]);
      armed = true;
      changed();
      preview.run(state());
      announce('Example loaded.');
    }
  });
}

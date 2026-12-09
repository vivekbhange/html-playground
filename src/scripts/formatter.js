import { beautifyCode, minifyCode, guessLang } from '../lib/format.js';
import { setupLayout } from './layout.js';

const root = document.querySelector('[data-formatter]');
if (root) {
  setupLayout(root, 'html-playground:formatter');
  const $ = (s) => root.querySelector(s);
  const input = $('#input');
  const output = $('#output');
  const langSel = $('[data-lang]');
  const info = $('[data-info]');
  const announcer = $('[data-announce]');
  const announce = (m) => { announcer.textContent = ''; setTimeout(() => { announcer.textContent = m; }, 100); };
  const size = (s) => new Blob([s]).size;
  const lang = () => (langSel.value === 'auto' ? guessLang(input.value) : langSel.value);
  const NAMES = { html: 'HTML', css: 'CSS', js: 'JavaScript' };

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'beautify' || act === 'minify') {
      if (!input.value.trim()) { announce('Paste some code first.'); input.focus(); return; }
      const l = lang();
      btn.disabled = true;
      try {
        output.value = act === 'beautify' ? beautifyCode(input.value, l) : await minifyCode(input.value, l);
        const a = size(input.value), b = size(output.value);
        info.textContent = `${NAMES[l]} · ${a.toLocaleString()} → ${b.toLocaleString()} bytes${b < a ? ` (${Math.round((1 - b / a) * 100)}% smaller)` : ''}`;
        announce(act === 'beautify' ? 'Beautified.' : 'Minified.');
      } catch (err) {
        output.value = '';
        info.textContent = `Could not ${act} this ${NAMES[l]}: ${err?.message || err}`;
        announce(info.textContent);
      } finally {
        btn.disabled = false;
      }
    }
    if (act === 'copy') {
      try { await navigator.clipboard.writeText(output.value); announce('Copied.'); btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = 'Copy result'; }, 1500); } catch { output.select(); }
    }
    if (act === 'download') {
      const ext = lang();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([output.value || input.value], { type: 'text/plain;charset=utf-8' }));
      a.download = `formatted.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  });
}

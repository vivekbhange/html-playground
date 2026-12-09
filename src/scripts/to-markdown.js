import { htmlToMarkdown } from '../lib/to-markdown.js';
import { deflateSync, strToU8 } from 'fflate';
import { setupLayout } from './layout.js';

// Same share format as markdown.vivekbhange.tech (#md=…), so the result opens there directly.
const mdLink = (md) => {
  const u8 = deflateSync(strToU8(md), { level: 9 });
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return `https://markdown.vivekbhange.tech/#md=${btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
};

const root = document.querySelector('[data-to-md]');
if (root) {
  setupLayout(root, 'html-playground:to-md');
  const $ = (s) => root.querySelector(s);
  const input = $('#input');
  const output = $('#output');
  const info = $('[data-info]');
  const announcer = $('[data-announce]');
  const announce = (m) => { announcer.textContent = ''; setTimeout(() => { announcer.textContent = m; }, 100); };

  let t;
  const convert = () => {
    try {
      output.value = input.value.trim() ? htmlToMarkdown(input.value) : '';
      info.textContent = output.value ? `${output.value.split('\n').length.toLocaleString()} lines of Markdown` : 'The Markdown updates as you type.';
    } catch (err) {
      info.textContent = `Could not convert: ${err?.message || err}`;
    }
  };
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(convert, 200); });

  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'copy') { try { await navigator.clipboard.writeText(output.value); announce('Copied.'); btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = 'Copy Markdown'; }, 1500); } catch { output.select(); } }
    if (act === 'download') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([output.value], { type: 'text/markdown;charset=utf-8' }));
      a.download = 'converted.md';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    if (act === 'preview') {
      if (!output.value) { announce('Paste some HTML first.'); return; }
      window.open(mdLink(output.value), '_blank', 'noopener');
    }
    if (act === 'clear') { input.value = ''; convert(); input.focus(); }
  });
}

// HTML viewer. Scripts off (default): the HTML is shown in <iframe sandbox srcdoc>, with no tokens at all,
// so nothing in it can run, and it also inherits this page's CSP. Scripts on: the playground's sandbox.
import { createPreview } from './preview.js';
import { encode } from '../lib/share.js';
import { splitDocument } from '../lib/frame-doc.js';
import { setupLayout } from './layout.js';

const root = document.querySelector('[data-viewer]');
if (root) { setupLayout(root, 'html-playground:viewer'); init(root); }

function init(root) {
  const $ = (s) => root.querySelector(s);
  const src = $('#src');
  const host = $('[data-frame-host]');
  const scripts = $('[data-scripts]');
  const info = $('[data-info]');
  const label = $('[data-mode-label]');
  const announcer = $('[data-announce]');
  const preview = createPreview(host, {});
  const announce = (m) => { announcer.textContent = ''; setTimeout(() => { announcer.textContent = m; }, 100); };

  function show() {
    const html = src.value;
    const bytes = new Blob([html]).size;
    info.textContent = html.trim() ? `${bytes.toLocaleString()} bytes · ${html.split('\n').length.toLocaleString()} lines` : 'Nothing loaded yet.';
    if (scripts.checked) {
      label.textContent = 'Rendered (scripts on, sandboxed)';
      preview.run({ html, css: '', js: '' });
      return;
    }
    preview.stop();
    label.textContent = 'Rendered (scripts off)';
    const frame = document.createElement('iframe');
    frame.className = 'view-frame';
    frame.setAttribute('sandbox', ''); // no scripts, no forms, no pop-ups, no navigation, opaque origin
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.setAttribute('title', 'Rendered HTML');
    frame.srcdoc = html;
    host.replaceChildren(frame);
  }

  let t;
  src.addEventListener('input', () => { clearTimeout(t); t = setTimeout(show, 300); });
  scripts.addEventListener('change', () => { show(); announce(scripts.checked ? 'Scripts on.' : 'Scripts off.'); });

  async function openFile(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { announce('That file is over 5 MB.'); return; }
    src.value = await file.text();
    show();
    announce(`Opened ${file.name}.`);
  }
  $('#open-file').addEventListener('change', (e) => { openFile(e.target.files[0]); e.target.value = ''; });
  document.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', (e) => { const f = e.dataTransfer?.files?.[0]; if (f) { e.preventDefault(); openFile(f); } });

  root.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'clear') { src.value = ''; show(); src.focus(); }
    if (act === 'to-playground') location.href = `/#code=${encode(splitDocument(src.value))}`;
  });
  show();
}

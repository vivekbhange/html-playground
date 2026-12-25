// Builds the document that runs inside the sandboxed preview frame.
// The frame (public/frame/index.html) has an opaque origin and its own strict CSP from public/_headers,
// so this code cannot read the playground page, its drafts or cookies, navigate it, or open windows.

/**
 * The console bridge, injected first. It forwards console output, errors and alert()/confirm()/prompt()
 * to the parent as plain data tagged with this run's id. The parent checks event.source and the id.
 */
export function bridge(runId) {
  return `(function () {
  var RUN = ${JSON.stringify(String(runId))};
  var sent = 0, LIMIT = 500;
  function fmt(v, depth, seen) {
    depth = depth || 0; seen = seen || [];
    try {
      if (v === null) return 'null';
      if (v === undefined) return 'undefined';
      var t = typeof v;
      if (t === 'string') return depth ? JSON.stringify(v) : v;
      if (t === 'number' || t === 'boolean' || t === 'bigint') return String(v);
      if (t === 'symbol') return v.toString();
      if (t === 'function') return 'ƒ ' + (v.name || 'anonymous') + '()';
      if (v instanceof Error) return (v.stack || (v.name + ': ' + v.message));
      if (typeof Node !== 'undefined' && v instanceof Node) return (v.outerHTML || v.nodeName || '').slice(0, 300);
      if (seen.indexOf(v) !== -1) return '[circular]';
      if (depth > 3) return Array.isArray(v) ? '[…]' : '{…}';
      seen.push(v);
      if (Array.isArray(v)) return '[' + v.slice(0, 50).map(function (x) { return fmt(x, depth + 1, seen); }).join(', ') + (v.length > 50 ? ', …' : '') + ']';
      var keys = Object.keys(v).slice(0, 50);
      return '{' + keys.map(function (k) { return k + ': ' + fmt(v[k], depth + 1, seen); }).join(', ') + (Object.keys(v).length > 50 ? ', …' : '') + '}';
    } catch (e) { return '[unprintable]'; }
  }
  function send(level, args) {
    if (sent >= LIMIT) return;
    sent++;
    var text = Array.prototype.map.call(args, function (a) { return fmt(a); }).join(' ');
    if (sent === LIMIT) { level = 'warn'; text = 'Console limit reached: further messages from this run are hidden.'; }
    try { parent.postMessage({ hp: RUN, level: level, text: String(text).slice(0, 5000) }, '*'); } catch (e) {}
  }
  ['log', 'info', 'warn', 'error', 'debug'].forEach(function (level) {
    var orig = console[level];
    console[level] = function () { send(level, arguments); if (orig) try { orig.apply(console, arguments); } catch (e) {} };
  });
  window.addEventListener('error', function (e) {
    send('error', [e.error && e.error.stack ? e.error.stack : (e.message + (e.lineno ? ' (line ' + e.lineno + ')' : ''))]);
  });
  window.addEventListener('unhandledrejection', function (e) { send('error', ['Unhandled promise rejection: ' + fmt(e.reason)]); });
  document.addEventListener('securitypolicyviolation', function (e) {
    send('warn', ['Blocked by the preview\\'s security policy: ' + (e.blockedURI || e.violatedDirective) + '. Turn on "Allow network" to load things from other sites.']);
  });
  window.alert = function (m) { send('info', ['alert: ' + fmt(m)]); };
  window.confirm = function (m) { send('info', ['confirm: ' + fmt(m) + ' (answered OK)']); return true; };
  window.prompt = function (m, d) { send('info', ['prompt: ' + fmt(m) + ' (answered with the default)']); return d == null ? '' : String(d); };
})();`;
}

// Stop user text from closing our wrapper tags early.
const safeStyle = (css) => String(css).replace(/<\/style/gi, '<\\/style');
const safeScript = (js) => String(js).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');

/**
 * Turns the three editors into one HTML document. If the HTML is already a full document
 * (has <html>, <head> or <!doctype>), the bridge and CSS go into its head and the JS before </body>.
 */
export function buildDocument({ html = '', css = '', js = '' }, runId = 'run') {
  const head = `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><script>${bridge(runId)}</script>${css.trim() ? `<style>${safeStyle(css)}</style>` : ''}`;
  const tail = js.trim() ? `<script>${safeScript(js)}\n//# sourceURL=script.js</script>` : '';
  const src = String(html);
  if (/<html[\s>]|<head[\s>]|<!doctype/i.test(src)) {
    let out = src;
    if (/<head[^>]*>/i.test(out)) out = out.replace(/<head[^>]*>/i, (m) => m + head);
    else if (/<html[^>]*>/i.test(out)) out = out.replace(/<html[^>]*>/i, (m) => `${m}<head>${head}</head>`);
    else out = head + out;
    if (tail) out = /<\/body>/i.test(out) ? out.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${tail}</body>`) : out + tail;
    return out;
  }
  return `<!doctype html><html><head>${head}</head><body>${src}${tail}</body></html>`;
}

/** A single downloadable .html file (no bridge: the user's code as written). */
export function standalone({ html = '', css = '', js = '' }, title = 'Playground') {
  const src = String(html);
  if (/<html[\s>]|<!doctype/i.test(src) && !css.trim() && !js.trim()) return src;
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${css.trim() ? `<style>\n${safeStyle(css)}\n</style>\n` : ''}</head>
<body>
${src}
${js.trim() ? `<script>\n${safeScript(js)}\n</script>\n` : ''}</body>
</html>
`;
}

// The types a browser runs as a classic script (the HTML standard's list of JavaScript MIME types).
const JS_TYPE = /^(?:(?:text|application)\/(?:x-)?(?:java|ecma)script|text\/(?:javascript1\.[0-5]|jscript|livescript))$/i;

/** The value of one attribute in a tag's attribute text: null when it is missing, '' when it has no value. */
function attr(attrs, name) {
  for (const [, key, , dq, sq, bare] of attrs.matchAll(/([^\s"'<>\/=]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    if (key.toLowerCase() === name) return dq ?? sq ?? bare ?? '';
  }
  return null;
}

/** True for an inline script that runs as ordinary JavaScript. Modules, data, shaders and templates do not. */
function isPlainScript(attrs) {
  if (attr(attrs, 'src') !== null) return false;
  const type = attr(attrs, 'type');
  const language = attr(attrs, 'language');
  if (type === null) return !language || JS_TYPE.test(`text/${language}`);
  return type === '' || JS_TYPE.test(type.trim());
}

/**
 * Splits a full .html file into the three editors: inline <style> and JavaScript <script> blocks move out.
 * Any other script (a module, JSON, a shader, a template) stays in the HTML with everything inside it.
 */
export function splitDocument(text) {
  let css = '', js = '';
  let html = String(text).replace(/<(style|script)(?=[\s>\/])((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/\1\s*>/gi, (all, tag, attrs, c) => {
    if (tag.toLowerCase() === 'style') css += (css ? '\n\n' : '') + c.trim();
    else if (isPlainScript(attrs)) js += (js ? '\n\n' : '') + c.trim();
    else return all;
    return '';
  });
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  // Keep the whole document only when its head loads something (stylesheets, external scripts).
  if (body && !/<link|<script/i.test(html.replace(body[0], ''))) html = body[1];
  return { html: html.trim(), css, js };
}

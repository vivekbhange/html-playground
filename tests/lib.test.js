import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encode, decode } from '../src/lib/share.js';
import { buildDocument, bridge, standalone, splitDocument } from '../src/lib/frame-doc.js';
import { beautifyCode, minifyHtml, minifyCode, guessLang } from '../src/lib/format.js';

test('share links round-trip all three editors, including Unicode', () => {
  const s = { html: '<h1>नमस्ते ✓</h1>', css: 'h1{color:red}', js: 'console.log("日本")' };
  const frag = encode(s);
  assert.match(frag, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(decode('#code=' + frag), s);
  assert.equal(decode('#other=1'), null);
  assert.equal(decode('#code=!!!'), null);
});

test('share decoding only accepts strings', () => {
  // A crafted link with non-string fields must not inject objects into the editors.
  const { deflateSync, strToU8 } = awaitFflate();
  const raw = Buffer.from(deflateSync(strToU8(JSON.stringify({ h: { evil: 1 }, c: 5, j: 'ok' })))).toString('base64url');
  assert.deepEqual(decode('#code=' + raw), { html: '', css: '', js: 'ok' });
});

import * as fflate from 'fflate';
function awaitFflate() { return fflate; }

test('the document wraps editors, bridge first, and cannot be broken out of', () => {
  const doc = buildDocument({ html: '<p>hi</p>', css: 'p{color:red}</style><script>alert(1)</script>', js: 'var s = "</script><b>x</b>";' }, 'abc');
  assert.ok(doc.startsWith('<!doctype html><html><head><meta charset="utf-8">'));
  assert.ok(doc.indexOf('var RUN = "abc"') < doc.indexOf('<style>'), 'bridge comes before user CSS');
  assert.equal((doc.match(/<\/style>/gi) || []).length, 1, 'CSS cannot close the style tag early');
  assert.ok(doc.includes(String.raw`<\/style><script>alert(1)</script></style>`), 'the fake tags stay as text inside the style element');
  assert.match(doc, /<body><p>hi<\/p><script>var s = "<\\\/script><b>x<\/b>";/);
});

test('full documents get the bridge in their head and JS before </body>', () => {
  const doc = buildDocument({ html: '<!doctype html><html><head><title>T</title></head><body><p>x</p></body></html>', js: 'go()' }, 'r1');
  assert.match(doc, /<head><meta charset="utf-8">.*var RUN = "r1".*<title>T<\/title>/s);
  assert.match(doc, /<p>x<\/p><script>go\(\)/);
  const noHead = buildDocument({ html: '<html><body>y</body></html>' }, 'r2');
  assert.match(noHead, /<html><head><meta charset/);
});

test('the bridge tags every message with the run id and caps flooding', () => {
  const b = bridge('run-7');
  assert.match(b, /var RUN = "run-7"/);
  assert.match(b, /LIMIT = 500/);
  assert.match(b, /window\.alert = function/);
  assert.doesNotMatch(b, /localStorage|document\.cookie|eval\(/);
});

test('standalone download and splitting a file back into editors', () => {
  const file = standalone({ html: '<p>a</p>', css: 'p{}', js: 'x()' }, 'Demo <1>');
  assert.match(file, /<title>Demo &lt;1&gt;<\/title>/);
  const back = splitDocument(file);
  assert.equal(back.html, '<p>a</p>');
  assert.equal(back.css, 'p{}');
  assert.equal(back.js, 'x()');
  const ext = splitDocument('<script src="a.js"></script><script type="application/ld+json">{}</script><p>z</p>');
  assert.equal(ext.js, '', 'external and JSON-LD scripts stay in the HTML');
});

test('splitting a file moves only real JavaScript out of the HTML', () => {
  for (const attrs of [
    ' id="vs" type="x-shader/x-vertex"', ' id="d" type="application/json"', ' type=application/json', " type = 'text/template'",
    ' type="text/babel"', ' type="module"', ' type="importmap"', ' type="application/ld+json"', ' type="speculationrules"',
    ' src = "a.js"', ' SRC=a.js', ' language="vbscript"', ' data-note="a > b" type="text/x-handlebars"',
  ]) {
    const block = `<script${attrs}><style>b{}</style>{"a":1}</script>`;
    assert.deepEqual(splitDocument(`${block}<script>go()</script>`), { html: block, css: '', js: 'go()' }, attrs);
  }
  for (const attrs of [
    '', ' type=""', ' type', ' type="text/javascript"', ' type=TEXT/JavaScript', ' type=" application/javascript "', ' type="text/ecmascript"',
    ' defer', ' data-src="x"', ' data-type="application/json"', ' language="JavaScript"', ' id="a>b"',
  ]) assert.deepEqual(splitDocument(`<p>a</p><script${attrs}>go()</script>`), { html: '<p>a</p>', css: '', js: 'go()' }, attrs);
  assert.deepEqual(splitDocument('<style media="print">p{}</style>\n<style>b{}</style><p>a</p>'), { html: '<p>a</p>', css: 'p{}\n\nb{}', js: '' });
});

test('beautify and minify', async () => {
  assert.equal(beautifyCode('<div><p>a</p></div>', 'html'), '<div>\n  <p>a</p>\n</div>\n');
  assert.equal(beautifyCode('a{color:red;margin:0}', 'css'), 'a {\n  color: red;\n  margin: 0\n}\n');
  assert.match(beautifyCode('function f(){return 1}', 'js'), /function f\(\) \{\n  return 1\n\}/);
  assert.equal(minifyHtml('<div>\n  <!-- note -->\n  <p>a   b</p>\n</div>'), '<div><p>a b</p></div>');
  assert.equal(minifyHtml('<pre>  keep\n  me </pre>\n<p> x </p>'), '<pre>  keep\n  me </pre><p> x </p>');
  assert.equal(minifyHtml('<!--[if IE]>x<![endif]-->'), '<!--[if IE]>x<![endif]-->');
  assert.equal(await minifyCode('a { color : red ; }', 'css'), 'a{color:red}');
  assert.match(await minifyCode('function add(first, second) { return first + second; } console.log(add(1, 2));', 'js'), /^function add\((\w),(\w)\)\{return \1\+\2\}console\.log\(add\(1,2\)\);$/);
  assert.equal(guessLang('<p>x</p>'), 'html');
  assert.equal(guessLang('body { margin: 0; }'), 'css');
  assert.equal(guessLang('const a = () => 1;'), 'js');
});

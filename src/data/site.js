// Site facts and page text.
export const SITE = {
  name: 'HTML Playground',
  origin: 'https://html.vivekbhange.tech',
  repo: 'https://github.com/vivekbhange/html-playground',
  author: 'Vivek Bhange',
  authorUrl: 'https://vivekbhange.tech',
  hub: 'https://vivekbhange.tech/tools/',
  markdown: 'https://markdown.vivekbhange.tech',
  pdf: 'https://pdf.vivekbhange.tech',
  updated: '2026-12-01',
};

export const NAV = [
  ['/', 'Playground'],
  ['/html-viewer/', 'HTML viewer'],
  ['/html-formatter/', 'Formatter'],
  ['/html-to-markdown/', 'HTML to Markdown'],
];

const PRIVATE = {
  q: 'Is my code uploaded or saved anywhere?',
  a: 'No. Everything runs in your browser. Your code is never sent to a server. A draft is kept in this browser only. Share links carry the code inside the link itself, after the # sign, which browsers never send to a server.',
};
const SANDBOX = {
  q: 'Is it safe to open a playground link someone sent me?',
  a: 'Yes. The preview runs in a locked-down sandbox with its own separate origin: the code in it cannot read this page, your drafts or cookies, cannot redirect the page, open pop-ups or submit forms, and by default cannot connect to the internet. Shared code also does not run until you press Run.',
};

export const PAGES = {
  home: {
    path: '/', name: 'HTML Playground',
    title: 'Online HTML Playground: Live HTML, CSS and JS Editor',
    description: 'Free online HTML playground: write HTML, CSS and JavaScript and see it live, with a console. Sandboxed and private. Share by link or download one HTML file.',
    h1: 'HTML playground: HTML, CSS and JavaScript, live',
    sub: 'Write HTML, CSS and JS and see it live, with a console. Runs in a locked sandbox.',
    lede: 'Write HTML, CSS and JavaScript and see the result as you type, with a console for logs and errors. The preview runs in a locked-down sandbox, and nothing is uploaded.',
    steps: ['Type HTML, CSS and JavaScript in the three tabs, or open an .html file.', 'Watch the preview update. console.log output and errors appear in the console underneath.', 'Download the result as one .html file, or copy a share link.'],
    faq: [
      PRIVATE, SANDBOX,
      { q: 'Why can\'t my code load a library from a CDN or call an API?', a: 'For safety, the preview blocks all network requests by default. Tick "Allow network" to let it load scripts, styles, images and data from other https sites. It is still sandboxed and still cannot touch this page.' },
      { q: 'My code froze the preview. What now?', a: 'Press Stop. It throws the preview away completely. If the whole tab froze (some browsers run the preview in the same process), reload the page: your draft is saved.' },
    ],
  },
  viewer: {
    path: '/html-viewer/', name: 'HTML Viewer',
    title: 'HTML Viewer: Open HTML Files Safely',
    description: 'Paste HTML or open an .html file to see it rendered, safely. Scripts stay off unless you turn them on, and the file is never uploaded. Free, no sign-up.',
    h1: 'HTML viewer',
    sub: 'Paste HTML or open an .html file to see it rendered. Scripts are off by default.',
    lede: 'Paste HTML or open an .html file to see how it looks. Scripts are off by default, so even an unknown file cannot do anything, and the file never leaves your device.',
    steps: ['Paste HTML, or open or drop an .html file.', 'See it rendered next to the source.', 'Turn on "Run scripts" only if you trust the file, or send it to the playground to edit it.'],
    faq: [
      { q: 'Is it safe to open an HTML file I received?', a: 'With "Run scripts" off (the default), the file is shown in a sandbox where scripts cannot run, so it can only display content. With scripts on, it runs in the same sandbox as the playground: it still cannot read this page or your files.' },
      { q: 'Why do some styles or images not appear?', a: 'Stylesheets and scripts from other sites are blocked to keep the viewer safe. Images from https sites do load. In the playground you can tick "Allow network" to load everything.' },
      PRIVATE,
    ],
  },
  formatter: {
    path: '/html-formatter/', name: 'HTML Formatter',
    title: 'HTML Formatter: Beautify and Minify Code',
    description: 'Beautify or minify HTML, CSS and JavaScript in your browser. Paste messy code, get clean, indented code back, or shrink it for production. Free and private.',
    h1: 'HTML, CSS and JavaScript formatter',
    sub: 'Beautify or minify HTML, CSS and JavaScript in your browser.',
    lede: 'Turn messy or minified code into clean, indented code, or shrink it for production. Works for HTML, CSS and JavaScript, right in your browser.',
    steps: ['Paste your code. The language is detected, or pick it yourself.', 'Select Beautify for readable code, or Minify for the smallest size.', 'Copy the result or download it.'],
    faq: [
      { q: 'What does each button do?', a: 'Beautify adds consistent indentation and line breaks with js-beautify. Minify removes comments and extra whitespace: CSS with csso, JavaScript with terser (which also shortens variable names), and HTML with a careful routine that leaves pre, textarea, script and style blocks untouched.' },
      { q: 'Can minifying break my HTML?', a: 'The HTML minifier is deliberately conservative, but removing whitespace between tags can change spacing between inline elements such as links or buttons placed side by side. Check the result before shipping it.' },
      PRIVATE,
    ],
  },
  markdown: {
    path: '/html-to-markdown/', name: 'HTML to Markdown',
    title: 'HTML to Markdown Converter: Free, Private',
    description: 'Convert HTML to clean Markdown in your browser, including tables, code blocks, links and lists. Copy it, download it, or open it in a live Markdown preview.',
    h1: 'Convert HTML to Markdown',
    sub: 'Paste HTML and get clean Markdown, with tables, code and links kept.',
    lede: 'Paste HTML from a web page, an email or a CMS and get clean Markdown back, with tables, code blocks, links and lists kept.',
    steps: ['Paste HTML into the left box.', 'The Markdown appears on the right as you type.', 'Copy it, download a .md file, or open it in the live Markdown preview.'],
    faq: [
      { q: 'What is kept and what is dropped?', a: 'Headings, paragraphs, bold and italic, links, images, lists, tables, code blocks, blockquotes and strikethrough are converted. Scripts, styles, forms and embedded frames are dropped. Layout from CSS, such as columns or colours, has no Markdown equivalent.' },
      { q: 'Is the pasted HTML run?', a: 'No. It is read as data only, so scripts in it never run and images in it are not loaded.' },
      PRIVATE,
    ],
  },
};

export const SAMPLE = {
  html: `<main class="card">
  <h1>Hello, playground</h1>
  <p>Edit the HTML, CSS and JavaScript tabs and watch this update.</p>
  <button id="btn">Click me</button>
  <p id="out">Clicked 0 times.</p>
</main>`,
  css: `body {
  font-family: system-ui, sans-serif;
  display: grid;
  place-items: center;
  min-height: 100vh;
  margin: 0;
  background: #f4f1ea;
}
.card {
  background: white;
  padding: 2rem 2.5rem;
  border-radius: 16px;
  box-shadow: 0 10px 30px rgb(0 0 0 / .08);
}
button {
  font: inherit;
  padding: .6rem 1.2rem;
  border: 0;
  border-radius: 999px;
  background: #007a6b;
  color: white;
  cursor: pointer;
}`,
  js: `let clicks = 0;
document.getElementById('btn').addEventListener('click', () => {
  clicks++;
  document.getElementById('out').textContent = \`Clicked \${clicks} time\${clicks === 1 ? '' : 's'}.\`;
  console.log('Clicked', clicks);
});
console.log('Ready. Logs appear in the console below the preview.');`,
};

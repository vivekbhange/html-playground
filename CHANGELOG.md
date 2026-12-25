# Changelog

## Unreleased

- Fixed: opening a file moved shader, JSON and template `<script>` blocks into the JS tab, so the page's own code stopped running. Only real JavaScript moves now (#2).

## 0.1.0 (2026-12-01)

First release at https://html.vivekbhange.tech.

- HTML, CSS and JavaScript playground with auto-run, Run/Stop, a console panel, share links, `.html` download and open.
- Sandboxed preview: `sandbox="allow-scripts"` with an opaque origin, a fresh frame per run, its own CSP with no network by default, and an "Allow network" toggle.
- Shared links never auto-run and never overwrite your draft.
- HTML viewer (scripts off by default), formatter and minifier for HTML, CSS and JS, and HTML to Markdown.

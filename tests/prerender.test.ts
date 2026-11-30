import assert from 'node:assert/strict';
import test from 'node:test';
import { renderPrerenderHtml } from '../src/server/prerender';

const template = `<!doctype html>
<html lang="fr" dir="ltr"><head>
<title>Original title</title>
<meta name="description" content="Original description" />
<meta property="og:title" content="Original title" />
<meta property="og:description" content="Original description" />
<meta property="og:url" content="https://example.com/" />
<meta property="og:image" content="https://example.com/original.png" />
<meta name="twitter:title" content="Original title" />
<meta name="twitter:description" content="Original description" />
<meta name="twitter:image" content="https://example.com/original.png" />
<link rel="canonical" href="https://example.com/" />
</head><body><div id="root"></div></body></html>`;

test('prerender updates metadata without duplicating canonical links', () => {
  const html = renderPrerenderHtml(template, {
    title: 'Article & guidance',
    description: 'Description <safe>',
    heading: 'Heading & more',
    paragraphs: ['Paragraph <script>alert(1)</script>'],
    canonicalUrl: 'https://example.com/articles/one',
  });

  assert.match(html, /<title>Article &amp; guidance<\/title>/);
  assert.match(html, /content="Description &lt;safe&gt;"/);
  assert.match(html, /<h1>Heading &amp; more<\/h1>/);
  assert.match(html, /Paragraph &lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /property="og:url" content="https:\/\/example.com\/articles\/one"/);
  assert.match(html, /property="og:image" content="https:\/\/example.com\/pwa-512x512.png"/);
  assert.equal((html.match(/rel="canonical"/g) ?? []).length, 1);
});

test('prerender appends a canonical link when the template has none', () => {
  const html = renderPrerenderHtml('<html><head><title>T</title></head><body><div id="root"></div></body></html>', {
    title: 'Title',
    description: 'Description',
    heading: 'Heading',
    paragraphs: [],
    canonicalUrl: 'https://example.com/questions',
  });

  assert.equal((html.match(/rel="canonical"/g) ?? []).length, 1);
  assert.match(html, /href="https:\/\/example.com\/questions"/);
});

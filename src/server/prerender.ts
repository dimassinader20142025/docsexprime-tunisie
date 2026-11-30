export interface PrerenderContent {
  title: string;
  description: string;
  heading: string;
  paragraphs: string[];
  canonicalUrl: string;
  imageUrl?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderPrerenderHtml(template: string, content: PrerenderContent): string {
  const title = escapeHtml(content.title);
  const description = escapeHtml(content.description);
  const heading = escapeHtml(content.heading);
  const canonicalUrl = escapeHtml(content.canonicalUrl);
  const imageUrl = escapeHtml(content.imageUrl ?? new URL('/pwa-512x512.png', content.canonicalUrl).toString());
  const body = `<main><h1>${heading}</h1>${content.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}</main>`;

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${title}</title>`)
    .replace(/<html[^>]*>/, () => '<html lang="fr" dir="ltr">')
    .replace(/<div id="root">[\s\S]*?<\/div>/, () => `<div id="root">${body}</div>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*("\s*\/?>)/, (_match, prefix: string, suffix: string) => `${prefix}${description}${suffix}`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*("\s*\/?>)/, (_match, prefix: string, suffix: string) => `${prefix}${title}${suffix}`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*("\s*\/?>)/, (_match, prefix: string, suffix: string) => `${prefix}${description}${suffix}`)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*("\s*\/?>)/, (_match, prefix: string, suffix: string) => `${prefix}${canonicalUrl}${suffix}`)
    .replace(/(<meta\s+property="og:image"\s+content=")[^"]*("\s*\/?>)/, (_match, prefix: string, suffix: string) => `${prefix}${imageUrl}${suffix}`)
    .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*("\s*\/?>)/, (_match, prefix: string, suffix: string) => `${prefix}${title}${suffix}`)
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*("\s*\/?>)/, (_match, prefix: string, suffix: string) => `${prefix}${description}${suffix}`)
    .replace(/(<meta\s+name="twitter:image"\s+content=")[^"]*("\s*\/?>)/, (_match, prefix: string, suffix: string) => `${prefix}${imageUrl}${suffix}`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*("\s*\/?>)/, (_match, prefix: string, suffix: string) => `${prefix}${canonicalUrl}${suffix}`);

  if (!/<link\s+rel="canonical"/.test(html)) {
    html = html.replace('</head>', `    <link rel="canonical" href="${canonicalUrl}" />\n  </head>`);
  }

  return html;
}

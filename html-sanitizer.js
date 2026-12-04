/**
 * Allowlist HTML sanitization for remote (GitBook) content before it is
 * rendered into the page. Markdown rendering via `marked` passes raw HTML
 * through, so this is the trust boundary that prevents stored/reflected XSS.
 */

const sanitizeHtml = require('sanitize-html');

const ALLOWED_TAGS = [
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'a', 'img', 'ul', 'ol', 'li',
  'blockquote', 'pre', 'code', 'strong', 'em', 'b', 'i', 'u', 's', 'del', 'ins',
  'hr', 'br', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'figure', 'figcaption', 'div', 'span', 'section', 'article',
  'iframe', 'video', 'audio', 'source', 'picture', 'sup', 'sub',
  'dl', 'dt', 'dd', 'mark', 'details', 'summary',
];

const SHARED_OPTIONS = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    '*': ['class', 'id', 'title', 'style', 'role'],
    a: ['href', 'name', 'target', 'rel', 'download'],
    img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading', 'decoding', 'fetchpriority'],
    iframe: ['src', 'title', 'allow', 'allowfullscreen', 'loading', 'width', 'height', 'frameborder'],
    video: ['src', 'controls', 'preload', 'width', 'height', 'poster'],
    audio: ['src', 'controls', 'preload'],
    source: ['src', 'type', 'srcset', 'media'],
    th: ['colspan', 'rowspan', 'scope'],
    td: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: {
    img: ['http', 'https', 'data'],
    source: ['http', 'https'],
  },
  allowProtocolRelative: true,
  allowedStyles: {
    '*': {
      'max-width': [/^\d+(?:\.\d+)?(?:px|%|em|rem)$/],
      width: [/^\d+(?:\.\d+)?(?:px|%|em|rem)$/],
      height: [/^\d+(?:\.\d+)?(?:px|%|em|rem)$/],
      'border-radius': [/^\d+(?:\.\d+)?(?:px|%|em|rem)$/],
      margin: [/^[\d\s.%-]+(?:px|em|rem|%)?$/],
      'padding-left': [/^\d+(?:\.\d+)?(?:px|%|em|rem)$/],
      'text-align': [/^(?:left|right|center)$/],
      color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i],
      'background-color': [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i],
    },
  },
  transformTags: {
    a: (tagName, attribs) => {
      const out = { ...attribs };
      if (out.target === '_blank') out.rel = 'noopener noreferrer';
      return { tagName, attribs: out };
    },
    img: (tagName, attribs) => {
      const out = { ...attribs };
      if (!out.loading) out.loading = 'lazy';
      return { tagName, attribs: out };
    },
  },
};

/** Sanitize content HTML rendered from markdown for the viewer. */
function sanitizeContentHtml(html) {
  return sanitizeHtml(html, SHARED_OPTIONS);
}

/**
 * Sanitize a full remote HTML document before proxying it. Slightly broader
 * than content sanitization (keeps <body>/<head> structure) but still strips
 * scripts, event handlers, and javascript: URLs.
 */
function sanitizeFullPageHtml(html) {
  return sanitizeHtml(html, {
    ...SHARED_OPTIONS,
    allowedTags: [...ALLOWED_TAGS, 'html', 'head', 'body', 'meta', 'link', 'style'],
    allowedAttributes: {
      ...SHARED_OPTIONS.allowedAttributes,
      '*': ['class', 'id', 'title', 'style', 'role', 'lang'],
      html: ['lang'],
      meta: ['charset', 'name', 'content', 'http-equiv'],
      link: ['rel', 'href', 'type'],
    },
  });
}

module.exports = { sanitizeContentHtml, sanitizeFullPageHtml };

import sanitizeHtml from 'sanitize-html'

export function sanitizeEditorialHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      ...sanitizeHtml.defaults.allowedTags,
      'audio', 'figure', 'figcaption', 'iframe', 'img', 'picture', 'source', 'video',
    ],
    allowedAttributes: {
      '*': ['class', 'title', 'role', 'aria-*'],
      a: ['href', 'target', 'rel'],
      img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading'],
      source: ['src', 'srcset', 'type', 'media', 'sizes'],
      video: ['src', 'poster', 'width', 'height', 'controls', 'preload', 'playsinline'],
      audio: ['src', 'controls', 'preload', 'data-title', 'data-artist', 'data-cover'],
      iframe: ['src', 'width', 'height', 'loading', 'allowfullscreen', 'allow'],
      td: ['colspan', 'rowspan'],
      th: ['colspan', 'rowspan', 'scope'],
    },
    allowedSchemes: ['https', 'http', 'mailto', 'tel'],
    allowedSchemesByTag: { iframe: ['https'] },
    allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'],
    allowIframeRelativeUrls: false,
    allowProtocolRelative: false,
    transformTags: {
      a(tagName, attribs) {
        if (attribs.target?.trim().toLowerCase() === '_blank') attribs.rel = 'noopener noreferrer'
        return { tagName, attribs }
      },
    },
    exclusiveFilter: frame => frame.tag === 'iframe' && !frame.attribs.src,
  })
}

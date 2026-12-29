import { getCollection } from 'astro:content'
import { siteConfig } from '@/config'
import rss from '@astrojs/rss'
import type { APIContext } from 'astro'
import MarkdownIt from 'markdown-it'
import sanitizeHtml from 'sanitize-html'

const parser = new MarkdownIt()
const MDX_COMPONENT_FALLBACK = '> [交互式演示请前往原文页面查看]'

function countDelimiterDelta(line: string): number {
  let delta = 0
  let inQuote: string | null = null
  let escaped = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQuote) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === inQuote) {
        inQuote = null
      }
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      inQuote = ch
    } else if (ch === '{' || ch === '[' || ch === '(') {
      delta++
    } else if (ch === '}' || ch === ']' || ch === ')') {
      delta--
    }
  }
  return delta
}

function scanJsxOpeningTag(
  line: string,
  startIdx: number,
  initialBraceDepth: number,
): { status: 'self' | 'open' | 'pending'; braceDepth: number; endIdx: number } {
  let braceDepth = initialBraceDepth
  let inQuote: string | null = null
  let escaped = false

  for (let i = startIdx; i < line.length; i++) {
    const ch = line[i]
    if (inQuote) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === inQuote) {
        inQuote = null
      }
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      inQuote = ch
    } else if (ch === '{') {
      braceDepth++
    } else if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1)
    } else if (braceDepth === 0) {
      if (ch === '/' && line[i + 1] === '>') {
        return { status: 'self', braceDepth: 0, endIdx: i + 2 }
      }
      if (ch === '>') {
        return { status: 'open', braceDepth: 0, endIdx: i + 1 }
      }
    }
  }

  return { status: 'pending', braceDepth, endIdx: line.length }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function cleanMdxForRss(body: string): string {
  const lines = body.split(/\r?\n/)
  const out: string[] = []

  let fenceChar: '`' | '~' | null = null
  let fenceLen = 0
  let inImport = false
  let inExport = false
  let exportDepth = 0
  let inComment = false
  let jsxTagName: string | null = null
  let jsxOpening = false
  let jsxBraceDepth = 0
  let jsxNestDepth = 0
  let admonitionFenceLen = 0

  const emit = (text: string) => {
    if (admonitionFenceLen > 0) {
      out.push(text.trim() === '' ? '>' : `> ${text}`)
    } else {
      out.push(text)
    }
  }

  for (const line of lines) {
    const trimmed = line.trim()

    // Preserve fenced code blocks verbatim
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/)
    if (fenceChar) {
      emit(line)
      if (
        fenceMatch &&
        fenceMatch[1][0] === fenceChar &&
        fenceMatch[1].length >= fenceLen &&
        fenceMatch[2].trim() === ''
      ) {
        fenceChar = null
        fenceLen = 0
      }
      continue
    }
    if (fenceMatch && !inImport && !inExport && !inComment && !jsxTagName) {
      fenceChar = fenceMatch[1][0] as '`' | '~'
      fenceLen = fenceMatch[1].length
      emit(line)
      continue
    }

    // Continuation of multi-line ESM import
    if (inImport) {
      if (/\bfrom\s+['"][^'"]+['"]\s*;?\s*$/.test(trimmed)) {
        inImport = false
      }
      continue
    }

    // Continuation of multi-line ESM export
    if (inExport) {
      exportDepth += countDelimiterDelta(line)
      if (exportDepth <= 0) {
        inExport = false
        exportDepth = 0
      }
      continue
    }

    // Continuation of multi-line MDX JSX comment
    if (inComment) {
      if (/\*\/\}/.test(trimmed)) {
        inComment = false
      }
      continue
    }

    // Continuation of multi-line JSX component tag
    if (jsxTagName) {
      const escapedTag = escapeRegExp(jsxTagName)
      if (jsxOpening) {
        const scan = scanJsxOpeningTag(line, 0, jsxBraceDepth)
        jsxBraceDepth = scan.braceDepth
        if (scan.status === 'self') {
          jsxTagName = null
          jsxOpening = false
          jsxNestDepth = 0
        } else if (scan.status === 'open') {
          jsxOpening = false
          const rest = line.slice(scan.endIdx)
          const closeRe = new RegExp(`</${escapedTag}\\s*>`, 'g')
          const openRe = new RegExp(
            `<${escapedTag}(?=[\\s/>]|$)(?![^>]*/>)`,
            'g',
          )
          jsxNestDepth =
            1 +
            (rest.match(openRe) || []).length -
            (rest.match(closeRe) || []).length
          if (jsxNestDepth <= 0) {
            jsxTagName = null
            jsxNestDepth = 0
          }
        }
      } else {
        const openRe = new RegExp(`<${escapedTag}(?=[\\s/>]|$)(?![^>]*/>)`, 'g')
        const closeRe = new RegExp(`</${escapedTag}\\s*>`, 'g')
        jsxNestDepth += (trimmed.match(openRe) || []).length
        jsxNestDepth -= (trimmed.match(closeRe) || []).length
        if (jsxNestDepth <= 0) {
          jsxTagName = null
          jsxNestDepth = 0
        }
      }
      continue
    }

    // Strip top-level ESM import statements
    if (
      /^\s*import\s+['"][^'"]+['"]\s*;?\s*$/.test(line) ||
      /^\s*import\s+(?:type\s+)?(?:[*{\w][\s\S]*?)\s+from\s+['"][^'"]+['"]\s*;?\s*$/.test(
        line,
      )
    ) {
      continue
    }
    if (/^\s*import\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?\{[^}]*$/.test(line)) {
      inImport = true
      continue
    }

    // Strip top-level ESM export statements
    if (
      /^\s*export\s+(?:default\b|const\b|let\b|var\b|function\b|async\s+function\b|class\b|type\b|interface\b|\{|\*)/.test(
        line,
      )
    ) {
      const delta = countDelimiterDelta(line)
      if (delta > 0) {
        inExport = true
        exportDepth = delta
      }
      continue
    }

    // Strip standalone MDX JSX comments {/* ... */}
    if (/^\s*\{\/\*[\s\S]*?\*\/\}\s*$/.test(line)) {
      continue
    }
    if (/^\s*\{\/\*/.test(line)) {
      inComment = true
      continue
    }

    // Convert Fuwari admonition directives (:::note / :::tip / ...) into standard blockquotes
    if (admonitionFenceLen > 0) {
      const closeAdm = line.match(/^\s*(:{3,})\s*$/)
      if (closeAdm && closeAdm[1].length >= admonitionFenceLen) {
        while (out.length > 0 && out[out.length - 1] === '>') {
          out.pop()
        }
        admonitionFenceLen = 0
        out.push('')
        continue
      }
    } else {
      const openAdm = line.match(
        /^\s*(:{3,})(note|tip|important|caution|warning)(?:\[([^\]]*)\])?(?:\{[^}]*\})?\s*$/i,
      )
      if (openAdm) {
        admonitionFenceLen = openAdm[1].length
        const label = openAdm[3]?.trim() || openAdm[2].toUpperCase()
        out.push('', `> **${label}**`, '>')
        continue
      }
    }

    // Replace standalone PascalCase JSX component tags with a clean fallback line
    const jsxStart = line.match(/^(\s*<([A-Z][A-Za-z0-9_.]*))(?=[\s/>]|$)/)
    if (jsxStart) {
      const tagName = jsxStart[2]
      const escapedTag = escapeRegExp(tagName)
      const scan = scanJsxOpeningTag(line, jsxStart[1].length, 0)

      if (admonitionFenceLen > 0) {
        emit(MDX_COMPONENT_FALLBACK.replace(/^>\s*/, ''))
      } else {
        out.push('', MDX_COMPONENT_FALLBACK, '')
      }

      if (scan.status === 'self') {
        continue
      }
      if (scan.status === 'open') {
        const rest = line.slice(scan.endIdx)
        const openRe = new RegExp(`<${escapedTag}(?=[\\s/>]|$)(?![^>]*/>)`, 'g')
        const closeRe = new RegExp(`</${escapedTag}\\s*>`, 'g')
        const depth =
          1 +
          (rest.match(openRe) || []).length -
          (rest.match(closeRe) || []).length
        if (depth > 0) {
          jsxTagName = tagName
          jsxOpening = false
          jsxNestDepth = depth
        }
        continue
      }

      jsxTagName = tagName
      jsxOpening = true
      jsxBraceDepth = scan.braceDepth
      jsxNestDepth = 0
      continue
    }

    emit(line)
  }

  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export async function GET(context: APIContext) {
  const blog = await getCollection('posts', ({ data }) => {
    return import.meta.env.PROD ? data.draft !== true : true
  })
  const sortedBlog = blog.sort((a, b) => {
    const dateA = new Date(a.data.published)
    const dateB = new Date(b.data.published)
    return dateA > dateB ? -1 : 1
  })

  return rss({
    title: siteConfig.title,
    description: siteConfig.subtitle || 'No description',
    site: context.site ?? 'https://ziyue.cafe/',
    items: sortedBlog.map(post => {
      const body = post.id.endsWith('.mdx')
        ? cleanMdxForRss(post.body)
        : post.body
      return {
        title: post.data.title,
        pubDate: post.data.published,
        description: post.data.description,
        link: `/posts/${post.slug}/`,
        content: sanitizeHtml(parser.render(body), {
          allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
        }),
      }
    }),
    customData: `<language>${siteConfig.lang}</language>`,
  })
}

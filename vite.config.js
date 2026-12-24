import { defineConfig } from 'vite'
import vm from 'node:vm'

// index.html works on its own. At deploy time this also writes the page text into the HTML,
// so search engines and AI assistants can read it without running JavaScript.
// The browser draws the same content again from PORTFOLIO_DATA, so that stays the only place to edit.
const prerender = () => ({
  name: 'prerender',
  transformIndexHtml: {
    order: 'post',
    handler(html) {
      const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1])
      const content = scripts.find(code => code.includes('const PORTFOLIO_DATA')), templates = scripts.find(code => code.includes('const renderPage'))
      const { parts, person } = vm.runInNewContext(`${content}\n${templates}\n;({ parts: renderPage(PORTFOLIO_DATA), person: renderPage.person(PORTFOLIO_DATA) })`)
      for (const [id, markup] of Object.entries(parts)) {
        html = html.replace(new RegExp(`(<(?:header|section)[^>]* id="${id}"[^>]*>)`), (all, tag) => tag + markup)
      }
      html = html.replace(/<noscript>[\s\S]*?<\/noscript>\n?/, '')   // the text itself is in the page now
      return html.replace('</head>', () => `<script type="application/ld+json">${person.replace(/</g, '\\u003c')}</script>\n</head>`)
    }
  }
})

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [prerender()]
})

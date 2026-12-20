// Gerado no `nuxt generate` (nitro.prerender.routes): vira o arquivo estático /sitemap.xml.
// Página nova? Acrescente aqui.
const PAGES = ['/', '/privacidade', '/termos', '/cookies']

export default defineEventHandler((event) => {
  const base = useRuntimeConfig(event).public.siteUrl.replace(/\/$/, '')
  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  const urls = PAGES.map(path => `  <url><loc>${base}${path}</loc></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
})

// Metadados comuns a todas as páginas: endereço canônico, imagem de compartilhamento e cartão do X/Twitter.
// Cada página define o próprio título e descrição (useSeoMeta).
export default defineNuxtPlugin(() => {
  const { appName, siteUrl } = useRuntimeConfig().public
  const route = useRoute()
  const base = siteUrl.replace(/\/$/, '')
  const url = () => `${base}${route.path === '/' ? '/' : route.path.replace(/\/$/, '')}`

  useSeoMeta({
    ogSiteName: appName,
    ogType: 'website',
    ogLocale: 'pt_BR',
    ogUrl: url,
    ogImage: `${base}/og.png`,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: `${appName}: editor do LIVTRA NanoCore com timbres de músicas`,
    twitterCard: 'summary_large_image',
  })
  useHead({ link: [{ rel: 'canonical', href: url }] })
})

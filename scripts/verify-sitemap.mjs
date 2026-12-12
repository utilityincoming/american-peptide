// Use the local production server by default. Set SITEMAP_ORIGIN for a deployed build.
const origin = new URL(process.env.SITEMAP_ORIGIN ?? 'http://localhost:3000')
async function request(path) {
  const response = await fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(30000) })
  if (response.status !== 200) throw new Error('HTTP ' + response.status)
  return response
}
const xml = await (await request('/sitemap.xml')).text()
const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), match => new URL(match[1].replaceAll('&amp;', '&')))
if (!urls.length) throw new Error('No sitemap entries')
let failed = 0
const queue = [...urls]
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const url = queue.pop()
    try {
      if (url.origin !== 'https://americanpeptide.com' || url.pathname.startsWith('//')) throw new Error('Unexpected origin or path')
      const response = await request(url.pathname + url.search)
      await response.body?.cancel()
    } catch (error) {
      failed++
      console.error(url.href, error.message)
    }
  }
}))
console.log(urls.length, 'sitemap URLs checked,', urls.filter(u => u.pathname.startsWith('/glossary/')).length, 'glossary terms,', failed, 'failures')
if (failed) process.exitCode = 1

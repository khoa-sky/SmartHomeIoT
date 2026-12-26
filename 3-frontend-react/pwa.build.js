import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export default function pwaBuild() {
  return {
    name:'sora-public-assets', apply:'build', enforce:'post',
    generateBundle(_, bundle) {
      const template = readFileSync('src/sw.template.js','utf8')
      const files = ['/offline.html','/sora-192.png','/sora-512.png','/sora-180.png','/favicon.svg','/manifest.webmanifest']
      const digest = createHash('sha256').update(template)
      for (const file of files) digest.update(readFileSync('public' + file))
      for (const path of Object.keys(bundle).sort()) {
        if (/^assets\/[^/]+\.(js|css|webp|png|jpe?g|svg|woff2)$/.test(path)) files.push('/' + path)
      }
      const assets = JSON.stringify(files)
      const version = digest.update(assets).digest('hex').slice(0,16)
      this.emitFile({type:'asset',fileName:'sw.js',source:template.replace('__BUILD_ID__',version).replace('__STATIC_FILES__',assets)})
    },
  }
}

// Copies the files this film needs but does not keep in git: GSAP and the five sound effects that ship
// with the hyperframes package. Run `npm install` first, then `npm run assets`.
import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const here = dirname(new URL(import.meta.url).pathname)
const gsap = join(dirname(require.resolve('gsap/package.json')), 'dist/gsap.min.js')
const sfx = join(dirname(require.resolve('hyperframes/package.json')), 'dist/skills/media-use/audio/assets/sfx')

mkdirSync(join(here, 'assets/vendor'), { recursive: true })
mkdirSync(join(here, 'assets/sfx'), { recursive: true })
copyFileSync(gsap, join(here, 'assets/vendor/gsap.min.js'))
for (const f of ['notification', 'click-soft', 'whoosh-short', 'whoosh', 'pop']) copyFileSync(join(sfx, f + '.mp3'), join(here, 'assets/sfx', f + '.mp3'))
console.log('assets/vendor/gsap.min.js and assets/sfx/*.mp3 are in place')

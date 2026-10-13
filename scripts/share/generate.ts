/**
 * URL を配って使ってもらうための素材を作り直し、中身を検査する（使い方は docs/share/README.md の「作り直し方」）。
 *
 *   npx tsx scripts/share/generate.ts          … すべて
 *   npx tsx scripts/share/generate.ts og       … 共有カードの画像（public/og-image.png）だけ
 *
 * 作るもの
 *   og … public/og-image.png（1200×630。LINE・X などに URL を貼ったときのカード。ひな形は scripts/share/og-image.html）
 *
 * 文字はすべて IPAPGothic（日本語の字形。fonts-ipafont-gothic）で描く。ほかのフォント（中国語の WenQuanYi など）に
 * 落ちた文字が1つでもあれば止まる（Chromium の DevTools Protocol で、実際に描画に使ったフォントを調べる）。
 *
 * 必要なもの：Chromium（既定は /opt/pw-browsers/chromium。PW_CHROMIUM_PATH で指定可。無ければ Playwright の既定）
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, type Browser, type Page } from '@playwright/test'
import { ROOT } from '../lib.ts'

const SHARE_SRC = join(ROOT, 'scripts/share')
const OG_IMAGE = join(ROOT, 'public/og-image.png')
const OG_MAX_BYTES = 150 * 1024

/** 描画に使ってよいフォント（日本語の字形） */
const JAPANESE_FONT = 'IPAPGothic'

class CheckError extends Error {}

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new CheckError(message)
}

function rel(p: string): string {
  return p.startsWith(`${ROOT}/`) ? p.slice(ROOT.length + 1) : p
}

/** PNG の幅と高さ（IHDR） */
function pngSize(buf: Buffer): { width: number; height: number } {
  check(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), 'PNG ではない')
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

async function launch(): Promise<Browser> {
  const fallback = '/opt/pw-browsers/chromium'
  const executablePath = process.env.PW_CHROMIUM_PATH || (existsSync(fallback) ? fallback : undefined)
  return chromium.launch({ executablePath })
}

interface DomNode {
  nodeId: number
  nodeType: number
  nodeName: string
  children?: DomNode[]
}

/**
 * ページの文字を実際に描画したフォントを調べ、IPAPGothic 以外が混じっていれば止める。
 * （font-family に書いたフォントに字形が無いと、Chromium は黙って別のフォントで描く。中国語のフォントに落ちると字形が変わる）
 */
async function assertJapaneseFontOnly(page: Page, what: string): Promise<number> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')
  const { root } = (await cdp.send('DOM.getDocument', { depth: -1 })) as unknown as { root: DomNode }
  const glyphs = new Map<string, number>()
  const elements: DomNode[] = []
  const walk = (n: DomNode) => {
    if (n.nodeType === 1) elements.push(n)
    n.children?.forEach(walk)
  }
  walk(root)
  for (const el of elements) {
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId: el.nodeId })
    for (const f of fonts) glyphs.set(f.familyName, (glyphs.get(f.familyName) ?? 0) + f.glyphCount)
  }
  await cdp.detach()
  const others = [...glyphs].filter(([family]) => family !== JAPANESE_FONT)
  check(others.length === 0, `${what}: ${JAPANESE_FONT} 以外のフォントで描いた文字がある → ${others.map(([f, n]) => `${f}（${n}字）`).join('、')}`)
  const total = glyphs.get(JAPANESE_FONT) ?? 0
  check(total > 0, `${what}: 文字が描画されていない（${JAPANESE_FONT} が入っていない？）`)
  return total
}

/** 共有カードの画像（public/og-image.png） */
async function makeOgImage(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.goto(pathToFileURL(join(SHARE_SRC, 'og-image.html')).href)
  await page.evaluate('document.fonts.ready')
  const glyphs = await assertJapaneseFontOnly(page, 'og-image.html')
  const overflow = await page.evaluate<boolean>('document.documentElement.scrollWidth > 1200 || document.documentElement.scrollHeight > 630')
  check(!overflow, 'og-image.html: 1200×630 からはみ出している')
  await page.screenshot({ path: OG_IMAGE, type: 'png' })
  await page.close()

  const buf = readFileSync(OG_IMAGE)
  const { width, height } = pngSize(buf)
  check(width === 1200 && height === 630, `og-image.png が ${width}×${height}（1200×630 にする）`)
  check(buf.length < OG_MAX_BYTES, `og-image.png が ${Math.round(buf.length / 1024)} KB（${OG_MAX_BYTES / 1024} KB 未満にする）`)
  console.log(`OK ${rel(OG_IMAGE)}（${width}×${height}・${Math.round(statSync(OG_IMAGE).size / 1024)} KB・${JAPANESE_FONT} ${glyphs}字）`)
}

const STEPS = { og: makeOgImage } as const
type Step = keyof typeof STEPS

async function main() {
  const args = process.argv.slice(2)
  const unknown = args.filter((a) => !(a in STEPS))
  if (unknown.length) {
    console.error(`使い方: npx tsx scripts/share/generate.ts [${Object.keys(STEPS).join('|')} ...]（不明: ${unknown.join(' ')}）`)
    process.exit(2)
  }
  const steps = (args.length ? args : Object.keys(STEPS)) as Step[]
  const browser = await launch()
  try {
    for (const s of steps) await STEPS[s](browser)
  } finally {
    await browser.close()
  }
}

main().catch((e) => {
  console.error(e instanceof CheckError ? `NG ${e.message}` : e)
  process.exit(1)
})

/**
 * URL を配って使ってもらうための素材を作り直し、中身を検査する（使い方は docs/share/README.md の「作り直し方」）。
 *
 *   npx tsx scripts/share/generate.ts             … すべて（og → qr → flyer の順）
 *   npx tsx scripts/share/generate.ts og          … 共有カードの画像だけ
 *   npx tsx scripts/share/generate.ts qr flyer    … QR コードとチラシだけ
 *
 * 作るもの
 *   og    … public/og-image.png（1200×630。LINE・X などに URL を貼ったときのカード。ひな形は scripts/share/og-image.html）
 *   qr    … docs/share/qr-kj17-spi.svg・qr-kj17-spi.png（中身は正式 URL そのまま。誤り訂正 M・余白 4 モジュール・PNG は 1024px）。
 *           作ったあと、PNG と SVG（Chromium で描画）を jsQR で読み取り、URL と完全に一致することを確かめる
 *   flyer … docs/share/flyer.pdf（A4 縦1枚。docs/share/flyer.html から）。PDF に入ったフォントが IPA のものだけで、
 *           1ページ・A4 で、主な文言が PDF の文字として入っていることを確かめる。pdf.js で PNG に描いて確認用に保存し、
 *           その画像の QR コードも読み取って URL と一致することを確かめる
 *
 * 文字はすべて IPAPGothic（日本語の字形。fonts-ipafont-gothic）で描く。ほかのフォント（中国語の WenQuanYi など）に
 * 落ちた文字が1つでもあれば止まる（Chromium の DevTools Protocol で、実際に描画に使ったフォントを調べる）。
 *
 * 必要なもの
 *   - Chromium（既定は /opt/pw-browsers/chromium。PW_CHROMIUM_PATH で指定可。無ければ Playwright の既定）
 *   - qr・flyer は npm レジストリへの接続：qrcode・jsqr・pngjs・pdfjs-dist を package.json に足さず、
 *     一時ディレクトリ（SHARE_TOOLS_DIR。既定は OS の一時ディレクトリの kj17-share-tools）に入れて使う
 *   - 確認用の PNG（チラシの PDF を描いたもの）の置き場所は SHARE_PREVIEW_DIR（既定は OS の一時ディレクトリの kj17-share-preview）
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { inflateSync } from 'node:zlib'
import { chromium, type Browser, type Page } from '@playwright/test'
import { ROOT } from '../lib.ts'

/** QR コード・チラシに載せる正式 URL（vite.config.ts の PRODUCTION_URL と同じ） */
const SITE_URL = 'https://kj17-spi.kajims.com/'

const SHARE_SRC = join(ROOT, 'scripts/share')
const SHARE_DOCS = join(ROOT, 'docs/share')
const OG_IMAGE = join(ROOT, 'public/og-image.png')
const OG_MAX_BYTES = 150 * 1024
const QR_SVG = join(SHARE_DOCS, 'qr-kj17-spi.svg')
const QR_PNG = join(SHARE_DOCS, 'qr-kj17-spi.png')
const QR_OPTIONS = { errorCorrectionLevel: 'M', margin: 4 } as const
const QR_PNG_WIDTH = 1024
const FLYER_HTML = join(SHARE_DOCS, 'flyer.html')
const FLYER_PDF = join(SHARE_DOCS, 'flyer.pdf')
const PREVIEW_DIR = process.env.SHARE_PREVIEW_DIR || join(tmpdir(), 'kj17-share-preview')

/** 描画に使ってよいフォント（日本語の字形） */
const JAPANESE_FONT = 'IPAPGothic'
/** PDF に入っていてよいフォント（サブセットの接頭辞「ABCDEF+」を除いた名前） */
const PDF_FONTS = new Set(['IPAPGothic', 'IPAGothic'])

/** 一時ディレクトリに入れて使う npm パッケージ（package.json には足さない） */
const TOOLS = { qrcode: '1.5.4', jsqr: '1.4.0', pngjs: '7.0.0', 'pdfjs-dist': '4.10.38' } as const

class CheckError extends Error {}

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new CheckError(message)
}

function rel(p: string): string {
  return p.startsWith(`${ROOT}/`) ? p.slice(ROOT.length + 1) : p
}

function kb(bytes: number): string {
  return `${Math.round(bytes / 1024)} KB`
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

let toolsRequire: NodeRequire | null = null

/** TOOLS を一時ディレクトリに入れ（入っていれば入れ直さない）、そこから require できるようにする */
function tools(): { require: NodeRequire; dir: string } {
  const dir = process.env.SHARE_TOOLS_DIR || join(tmpdir(), 'kj17-share-tools')
  if (!toolsRequire) {
    const installed = (name: string) => {
      try {
        return JSON.parse(readFileSync(join(dir, 'node_modules', name, 'package.json'), 'utf8')).version as string
      } catch {
        return null
      }
    }
    if (Object.entries(TOOLS).some(([name, version]) => installed(name) !== version)) {
      console.log(`… ${Object.entries(TOOLS).map(([n, v]) => `${n}@${v}`).join(' ')} を ${dir} に入れる`)
      mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, 'package.json'), `${JSON.stringify({ private: true, dependencies: TOOLS }, null, 2)}\n`)
      execFileSync('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', '--omit=optional', '--no-package-lock'], {
        cwd: dir,
        stdio: ['ignore', 'ignore', 'inherit'],
      })
    }
    toolsRequire = createRequire(join(dir, 'package.json'))
  }
  return { require: toolsRequire, dir }
}

interface DomNode {
  nodeId: number
  nodeType: number
  children?: DomNode[]
}

/**
 * ページの文字を実際に描画したフォントを調べ、IPAPGothic 以外が混じっていれば止める。
 * （font-family に書いたフォントに字形が無いと、Chromium は黙って別のフォントで描く。中国語のフォントに落ちると字形が変わる）
 * 返り値は IPAPGothic で描いた字数。
 */
async function assertJapaneseFontOnly(page: Page, what: string): Promise<number> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('DOM.enable')
  await cdp.send('CSS.enable')
  const { root } = (await cdp.send('DOM.getDocument', { depth: -1 })) as unknown as { root: DomNode }
  const elements: DomNode[] = []
  const walk = (n: DomNode) => {
    if (n.nodeType === 1) elements.push(n)
    n.children?.forEach(walk)
  }
  walk(root)
  const glyphs = new Map<string, number>()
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

/** フォントと画像の読み込みを待つ */
async function settle(page: Page) {
  await page.evaluate(
    'Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.complete ? null : new Promise((r) => { i.onload = i.onerror = r }))])',
  )
  const broken = await page.evaluate<string[]>('[...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute("src"))')
  check(broken.length === 0, `画像が読み込めない: ${broken.join(', ')}`)
}

// ---------------------------------------------------------------------------------------------
// og：共有カードの画像

async function makeOgImage(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.goto(pathToFileURL(join(SHARE_SRC, 'og-image.html')).href)
  await settle(page)
  const glyphs = await assertJapaneseFontOnly(page, 'og-image.html')
  const overflow = await page.evaluate<boolean>('document.documentElement.scrollWidth > 1200 || document.documentElement.scrollHeight > 630')
  check(!overflow, 'og-image.html: 1200×630 からはみ出している')
  await page.screenshot({ path: OG_IMAGE, type: 'png' })
  await page.close()

  const buf = readFileSync(OG_IMAGE)
  const { width, height } = pngSize(buf)
  check(width === 1200 && height === 630, `og-image.png が ${width}×${height}（1200×630 にする）`)
  check(buf.length < OG_MAX_BYTES, `og-image.png が ${kb(buf.length)}（${kb(OG_MAX_BYTES)} 未満にする）`)
  console.log(`OK ${rel(OG_IMAGE)}（${width}×${height}・${kb(statSync(OG_IMAGE).size)}・${JAPANESE_FONT} ${glyphs}字）`)
}

// ---------------------------------------------------------------------------------------------
// qr：QR コード

interface Decoded {
  data: string
  version: number
}

/** RGBA の画素から QR コードを読み取る（jsQR） */
function decodeQr(rgba: Uint8Array, width: number, height: number): Decoded | null {
  const jsQR = tools().require('jsqr') as (d: Uint8ClampedArray, w: number, h: number) => Decoded | null
  return jsQR(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength), width, height)
}

function readPng(buf: Buffer): { width: number; height: number; data: Buffer } {
  const { PNG } = tools().require('pngjs') as { PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } } }
  return PNG.sync.read(buf)
}

async function makeQr(browser: Browser) {
  const QRCode = tools().require('qrcode') as {
    create(text: string, opts: object): { version: number; modules: { size: number } }
    toBuffer(text: string, opts: object): Promise<Buffer>
    toString(text: string, opts: object): Promise<string>
  }
  const symbol = QRCode.create(SITE_URL, QR_OPTIONS)
  const modules = symbol.modules.size + QR_OPTIONS.margin * 2

  const png = await QRCode.toBuffer(SITE_URL, { ...QR_OPTIONS, type: 'png', width: QR_PNG_WIDTH, color: { dark: '#000000ff', light: '#ffffffff' } })
  const svg = await QRCode.toString(SITE_URL, { ...QR_OPTIONS, type: 'svg', width: QR_PNG_WIDTH, color: { dark: '#000000ff', light: '#ffffffff' } })
  mkdirSync(SHARE_DOCS, { recursive: true })
  writeFileSync(QR_PNG, png)
  writeFileSync(QR_SVG, svg.endsWith('\n') ? svg : `${svg}\n`)

  // PNG：大きさ・余白・読み取り
  const img = readPng(png)
  check(img.width === QR_PNG_WIDTH && img.height === QR_PNG_WIDTH, `qr PNG が ${img.width}×${img.height}（${QR_PNG_WIDTH}×${QR_PNG_WIDTH} にする）`)
  let minX = img.width
  let minY = img.height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4] < 128) {
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
    }
  }
  const quiet = Math.floor((QR_OPTIONS.margin * QR_PNG_WIDTH) / modules)
  const margins = [minX, minY, img.width - 1 - maxX, img.height - 1 - maxY]
  check(margins.every((m) => m >= quiet), `qr PNG の余白が ${QR_OPTIONS.margin} モジュール（${quiet}px）より狭い: ${margins.join('/')}px`)
  const fromPng = decodeQr(img.data, img.width, img.height)
  check(fromPng?.data === SITE_URL, `qr PNG を読み取ると ${JSON.stringify(fromPng?.data)}（${SITE_URL} のはず）`)
  check(fromPng.version === symbol.version, `qr PNG の型番が ${fromPng.version}（${symbol.version} のはず）`)

  // SVG：Chromium で描いて読み取る（印刷物にはこちらを使う）
  check(svg.includes(`viewBox="0 0 ${modules} ${modules}"`), `qr SVG の viewBox が 0 0 ${modules} ${modules} でない`)
  const page = await browser.newPage({ viewport: { width: modules * 20, height: modules * 20 }, deviceScaleFactor: 1 })
  await page.setContent(
    `<html><body style="margin:0;background:#fff"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" style="display:block;width:100vw;height:100vh"></body></html>`,
  )
  await settle(page)
  const shot = readPng(await page.screenshot({ type: 'png' }))
  await page.close()
  const fromSvg = decodeQr(shot.data, shot.width, shot.height)
  check(fromSvg?.data === SITE_URL, `qr SVG を読み取ると ${JSON.stringify(fromSvg?.data)}（${SITE_URL} のはず）`)

  console.log(
    `OK ${rel(QR_SVG)}・${rel(QR_PNG)}（${SITE_URL}・型番 ${symbol.version}・誤り訂正 ${QR_OPTIONS.errorCorrectionLevel}・余白 ${QR_OPTIONS.margin}・` +
      `PNG ${QR_PNG_WIDTH}px ${kb(png.length)}・PNG/SVG とも読み取り一致）`,
  )
}

// ---------------------------------------------------------------------------------------------
// flyer：チラシ（A4 の PDF）

/** PDF の中身（圧縮されたストリームは展開して）を文字列にする。フォント名やページを数えるため */
function pdfText(pdf: Buffer): string {
  const raw = pdf.toString('latin1')
  const parts = [raw]
  const re = /stream\r?\n/g
  for (let m = re.exec(raw); m; m = re.exec(raw)) {
    const start = m.index + m[0].length
    const end = raw.indexOf('endstream', start)
    if (end < 0) break
    try {
      parts.push(inflateSync(pdf.subarray(start, end)).toString('latin1'))
    } catch {
      // 圧縮されていない・フォントの本体など、展開できないストリームは飛ばす
    }
    re.lastIndex = end
  }
  return parts.join('\n')
}

/** チラシの PDF を pdf.js（ブラウザ）で描いて PNG にし、PDF から取り出した文字列も返す */
async function renderPdf(browser: Browser, pdf: Buffer, out: string): Promise<{ pages: number; text: string }> {
  const pdfjs = join(tools().dir, 'node_modules/pdfjs-dist/build')
  const origin = 'http://kj17-share.invalid'
  const files: Record<string, { body: Buffer | string; type: string }> = {
    '/render.html': {
      type: 'text/html',
      body: `<!doctype html><html><body style="margin:0;background:#fff"><canvas id="c" style="display:block"></canvas>
<script type="module">
import * as pdfjsLib from './pdf.mjs'
pdfjsLib.GlobalWorkerOptions.workerSrc = './pdf.worker.mjs'
try {
  const doc = await pdfjsLib.getDocument({ url: './flyer.pdf' }).promise
  const page = await doc.getPage(1)
  const viewport = page.getViewport({ scale: 2 })
  const c = document.getElementById('c')
  c.width = Math.floor(viewport.width)
  c.height = Math.floor(viewport.height)
  await page.render({ canvasContext: c.getContext('2d'), viewport }).promise
  const text = (await page.getTextContent()).items.map((i) => i.str).join('')
  window.__result = { pages: doc.numPages, text, width: c.width, height: c.height }
} catch (e) {
  window.__result = { error: String(e) }
}
</script></body></html>`,
    },
    '/pdf.mjs': { type: 'text/javascript', body: readFileSync(join(pdfjs, 'pdf.mjs')) },
    '/pdf.worker.mjs': { type: 'text/javascript', body: readFileSync(join(pdfjs, 'pdf.worker.mjs')) },
    '/flyer.pdf': { type: 'application/pdf', body: pdf },
  }
  const page = await browser.newPage({ viewport: { width: 1190, height: 1684 }, deviceScaleFactor: 1 })
  await page.route(`${origin}/**`, (route) => {
    const f = files[new URL(route.request().url()).pathname]
    return f ? route.fulfill({ status: 200, contentType: f.type, body: f.body }) : route.fulfill({ status: 404, body: '' })
  })
  await page.goto(`${origin}/render.html`)
  await page.waitForFunction('window.__result', null, { timeout: 60_000 })
  const result = await page.evaluate<{ pages: number; text: string; width: number; height: number; error?: string }>('window.__result')
  check(!result.error, `pdf.js で描けない: ${result.error}`)
  await page.setViewportSize({ width: result.width, height: result.height })
  await page.locator('#c').screenshot({ path: out })
  await page.close()
  return result
}

async function makeFlyer(browser: Browser) {
  check(existsSync(QR_SVG), `${rel(QR_SVG)} が無い（先に qr を作る）`)
  const page = await browser.newPage()
  await page.goto(pathToFileURL(FLYER_HTML).href)
  await page.emulateMedia({ media: 'print' })
  await settle(page)
  const glyphs = await assertJapaneseFontOnly(page, 'flyer.html')
  // 用紙（.sheet）からはみ出した要素が無い
  const outside = await page.evaluate<string[]>(`(() => {
    const sheet = document.querySelector('.sheet').getBoundingClientRect()
    const out = []
    for (const el of document.querySelectorAll('.sheet *')) {
      const b = el.getBoundingClientRect()
      if (!b.width && !b.height) continue
      if (b.left < sheet.left - 0.5 || b.right > sheet.right + 0.5 || b.top < sheet.top - 0.5 || b.bottom > sheet.bottom + 0.5) out.push(el.tagName.toLowerCase() + (el.className ? '.' + el.className : ''))
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) out.push(el.tagName.toLowerCase() + '（中身があふれている）')
    }
    return out
  })()`)
  check(outside.length === 0, `flyer.html: A4 からはみ出している → ${[...new Set(outside)].join('、')}`)
  await page.pdf({ path: FLYER_PDF, format: 'A4', printBackground: true, preferCSSPageSize: true })
  await page.close()

  const pdf = readFileSync(FLYER_PDF)
  const text = pdfText(pdf)
  const fonts = [...new Set([...text.matchAll(/\/BaseFont\s*\/([^\s/<>[\]()]+)/g)].map((m) => m[1].replace(/^[A-Z]{6}\+/, '')))]
  check(fonts.length > 0, 'flyer.pdf にフォントが見つからない')
  const foreign = fonts.filter((f) => !PDF_FONTS.has(f))
  check(foreign.length === 0, `flyer.pdf に IPA 以外のフォントが入っている → ${foreign.join('、')}`)
  check(!/WenQuanYi|WQY/i.test(text), 'flyer.pdf に WenQuanYi（中国語のフォント）の名前がある')
  const boxes = [...text.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m) => [Number(m[1]), Number(m[2])])
  check(boxes.length === 1, `flyer.pdf のページが ${boxes.length} 枚（1枚にする）`)
  const [w, h] = boxes[0]
  check(Math.abs(w - 595.28) < 1.5 && Math.abs(h - 841.89) < 1.5, `flyer.pdf の用紙が ${w}×${h}pt（A4 は 595×842pt）`)

  // pdf.js で描いて、確認用の PNG を残す。PDF の文字として主な文言が入っていることも確かめる
  mkdirSync(PREVIEW_DIR, { recursive: true })
  const preview = join(PREVIEW_DIR, 'flyer-page1.png')
  const rendered = await renderPdf(browser, pdf, preview)
  check(rendered.pages === 1, `pdf.js で見ると ${rendered.pages} ページ（1ページにする）`)
  const flat = rendered.text.replace(/\s+/g, '')
  const must = ['SPI練習ドリル', 'kj17-spi.kajims.com', '機内モードOK', 'ホーム画面に追加', 'SPIは株式会社リクルートマネジメントソリューションズの登録商標です。', 'どこにも送信されません']
  const lost = must.filter((s) => !flat.includes(s.replace(/\s+/g, '')))
  check(lost.length === 0, `flyer.pdf の文字に見つからない → ${lost.join('、')}`)
  // 印刷される QR コードも読み取れる
  const page1 = readPng(readFileSync(preview))
  const qr = decodeQr(page1.data, page1.width, page1.height)
  check(qr?.data === SITE_URL, `flyer.pdf の QR コードを読み取ると ${JSON.stringify(qr?.data)}（${SITE_URL} のはず）`)

  console.log(`OK ${rel(FLYER_PDF)}（A4 縦1ページ・${kb(pdf.length)}・フォント ${fonts.join('、')}・${JAPANESE_FONT} ${glyphs}字）`)
  console.log(`   確認用に PDF を描いた画像: ${preview}`)
}

// ---------------------------------------------------------------------------------------------

const STEPS = { og: makeOgImage, qr: makeQr, flyer: makeFlyer } as const
type Step = keyof typeof STEPS

async function main() {
  const args = process.argv.slice(2)
  const unknown = args.filter((a) => !(a in STEPS))
  if (unknown.length) {
    console.error(`使い方: npx tsx scripts/share/generate.ts [${Object.keys(STEPS).join('|')} ...]（不明: ${unknown.join(' ')}）`)
    process.exit(2)
  }
  const steps = (Object.keys(STEPS) as Step[]).filter((s) => !args.length || args.includes(s))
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

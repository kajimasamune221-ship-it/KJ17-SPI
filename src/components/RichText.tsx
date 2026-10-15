import { Fragment } from 'react'

/**
 * 問題文・本文・解説の表示。
 *  - 空行（\n\n）で段落を分け、段落内の \n は改行として扱う
 *  - 「|」で始まる行が2行以上続く部分は Markdown の表として描画する
 *  - 【 】で囲んだ部分は下線部として強調する
 *
 * wrapTables：表の文字のセルを、どの幅でも折り返す（入門編の説明の表のように、文が入る表で使う。
 * 問題の資料の表は、スマホでは折り返さずに横へスクロールさせる）
 */
export default function RichText({ text, className = '', wrapTables = false }: { text: string; className?: string; wrapTables?: boolean }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {splitBlocks(text).map((b, i) => (b.table ? <Table key={i} source={b.text} wrap={wrapTables} /> : <Paragraph key={i} text={b.text} />))}
    </div>
  )
}

/** 段落に分け、さらに段落の中で「|」で始まる行の連続（表）とそれ以外を切り分ける */
function splitBlocks(text: string): { table: boolean; text: string }[] {
  const out: { table: boolean; text: string }[] = []
  for (const block of text.split(/\n{2,}/)) {
    let cur: { table: boolean; lines: string[] } | null = null
    for (const line of block.split('\n')) {
      const table = line.trim().startsWith('|')
      if (!cur || cur.table !== table) {
        if (cur) out.push({ table: cur.table && cur.lines.length >= 2, text: cur.lines.join('\n') })
        cur = { table, lines: [] }
      }
      cur.lines.push(line)
    }
    if (cur) out.push({ table: cur.table && cur.lines.length >= 2, text: cur.lines.join('\n') })
  }
  return out.filter((b) => b.text.trim() !== '')
}

function cells(line: string): string[] {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
}

/** 広い画面では本文の列が画面の半分になるので、見出しと文字のセルは折り返して列に収める（数値のセルは折り返さない） */
function Table({ source, wrap }: { source: string; wrap: boolean }) {
  const lines = source.trim().split('\n')
  const isSeparator = (l: string) => cells(l).every((c) => /^:?-{2,}:?$/.test(c))
  const header = cells(lines[0])
  const body = lines.slice(isSeparator(lines[1] ?? '') ? 2 : 1).filter((l) => !isSeparator(l)).map(cells)
  const numeric = (s: string) => /^[-+]?[\d,.]+\s*[%％人円個台件回本点倍kmgt時間分秒]*$/.test(s)
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="min-w-full border-collapse text-sm">
        <thead>
          <tr>
            {header.map((h, i) => (
              <th key={i} className={`border border-slate-300 bg-slate-100 px-2 py-1.5 text-center font-bold ${wrap ? 'min-w-[4.5em]' : 'whitespace-nowrap lg:whitespace-normal'}`}>
                <Inline text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, r) => (
            <tr key={r}>
              {row.map((c, i) => (
                <td
                  key={i}
                  className={`border border-slate-300 px-2 py-1.5 ${i === 0 ? 'bg-slate-50 font-medium' : ''} ${numeric(c) ? 'whitespace-nowrap text-right tabular-nums' : wrap ? 'min-w-[4.5em]' : 'whitespace-nowrap lg:whitespace-normal'}`}
                >
                  <Inline text={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Paragraph({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <p className="leading-relaxed">
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          <Inline text={line} />
        </Fragment>
      ))}
    </p>
  )
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(【[^】]*】)/)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('【') && p.endsWith('】') ? (
          <span key={i} className="font-bold underline decoration-indigo-400 decoration-2 underline-offset-4">{p.slice(1, -1)}</span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  )
}

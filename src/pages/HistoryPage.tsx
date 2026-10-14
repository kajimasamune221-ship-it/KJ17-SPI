import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart3, Download, RotateCcw, Trash2, Upload } from 'lucide-react'
import { FIELDS, categoriesOf, findCategory } from '../data/categories'
import {
  clearHistory, exportHistory, getAttempts, importHistory, parseQuestionId, statsByCategory, subscribeHistory, wrongQuestionIds,
  type AttemptRecord,
} from '../lib/history'
import { loadAllQuestions } from '../lib/questions'
import type { Field } from '../lib/types'
import { formatDuration } from './ResultPage'

/** localStorage の記録を購読する（別画面で追記されても最新を表示する） */
export function useAttempts(): AttemptRecord[] {
  const snapshot = useRef<{ raw: AttemptRecord[] } | null>(null)
  return useSyncExternalStore(
    (fn) => {
      const unsubscribe = subscribeHistory(() => { snapshot.current = null; fn() })
      const onStorage = () => { snapshot.current = null; fn() }
      window.addEventListener('storage', onStorage)
      return () => { unsubscribe(); window.removeEventListener('storage', onStorage) }
    },
    () => {
      if (!snapshot.current) snapshot.current = { raw: getAttempts() }
      return snapshot.current.raw
    },
  )
}

/** スマホでの並び（FIELDS の順）。Tailwind が拾えるようにクラス名をそのまま書く */
const FIELD_ORDER: Record<string, string> = { higengo: 'order-1', gengo: 'order-2', english: 'order-3', kozo: 'order-4' }

function rateColor(rate: number): string {
  if (rate >= 0.8) return 'bg-emerald-500'
  if (rate >= 0.5) return 'bg-amber-400'
  return 'bg-rose-400'
}

/** 問題 ID から「分野・カテゴリ」の表示名（広い画面の最近の解答に添える） */
function categoryLabel(id: string): string {
  const p = parseQuestionId(id)
  if (!p) return ''
  const field = FIELDS.find((f) => f.id === p.field)?.name ?? p.field
  return `${field}・${findCategory(p.field, p.category)?.name ?? p.category}`
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export default function HistoryPage() {
  const attempts = useAttempts()
  const navigate = useNavigate()
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [stems, setStems] = useState<Map<string, string>>(new Map())
  const [reviewField, setReviewField] = useState<Field | 'all'>('all')

  useEffect(() => {
    let alive = true
    loadAllQuestions()
      .then((qs) => alive && setStems(new Map(qs.map((q) => [q.id, q.stem]))))
      .catch(() => { /* 問題文が読めなくても集計は表示できる */ })
    return () => { alive = false }
  }, [])

  const stats = useMemo(() => statsByCategory(attempts), [attempts])
  // 問題データから消えた問題は復習対象から外す（読み込み前は絞らない）
  const wrongIds = useMemo(() => wrongQuestionIds(attempts, stems.size ? new Set(stems.keys()) : null), [attempts, stems])
  const wrongFiltered = wrongIds.filter((id) => reviewField === 'all' || parseQuestionId(id)?.field === reviewField)
  const total = attempts.length
  const correct = attempts.filter((a) => a.correct).length
  const today = new Date().toDateString()
  const todayCount = attempts.filter((a) => new Date(a.at).toDateString() === today).length
  const recent = attempts.slice(-20).reverse()
  const solvedCount = useMemo(() => new Set(attempts.map((a) => a.id)).size, [attempts])

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportHistory(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const d = new Date()
    a.href = url
    a.download = `spi-history-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage({ ok: true, text: `${total}件の記録を書き出しました。` })
  }

  const doImport = async (file: File) => {
    const text = await file.text()
    const replace = total > 0 && window.confirm('いまの記録を読み込むファイルで置き換えますか？\n［OK］置き換える　［キャンセル］いまの記録に追加する')
    try {
      const r = importHistory(text, replace ? 'replace' : 'merge')
      setMessage({ ok: true, text: `${r.added}件を読み込みました（合計 ${r.total}件）。` })
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : '読み込みに失敗しました。' })
    }
  }

  const doClear = () => {
    if (window.confirm('学習記録をすべて削除します。元に戻せません。よろしいですか？')) {
      clearHistory()
      setMessage({ ok: true, text: '学習記録を削除しました。' })
    }
  }

  // 広い画面は3列の grid：上段に「数字（2列分）」と「復習（1列）」、中段にカテゴリ別の正答率（分野ごとのカードを2列）、
  // 下段に「最近の解答（2列分）」と「記録の移行（1列）」。DOM の順はスマホの縦の並びのまま
  const tile = 'rounded-2xl border border-slate-200 bg-white p-3 lg:flex lg:flex-col lg:justify-center lg:p-6'
  return (
    <div className="space-y-5 lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0">
      <h1 className="flex items-center gap-2 text-xl font-bold lg:col-span-3 lg:text-2xl"><BarChart3 className="h-6 w-6 text-indigo-600 lg:h-7 lg:w-7" />学習記録</h1>

      <section className="grid grid-cols-3 gap-2 text-center lg:col-span-2 lg:gap-5">
        <div className={tile}>
          <p className="text-xs text-slate-500 lg:text-sm">解答数</p>
          <p className="text-2xl font-bold tabular-nums lg:mt-1 lg:text-4xl">{total}</p>
          <p className="mt-1 hidden text-xs text-slate-400 lg:block">解いた問題 {solvedCount}問</p>
        </div>
        <div className={tile}>
          <p className="text-xs text-slate-500 lg:text-sm">正答率</p>
          <p className="text-2xl font-bold tabular-nums lg:mt-1 lg:text-4xl">{total ? Math.round((correct / total) * 100) : 0}<span className="text-sm lg:text-xl">%</span></p>
          <p className="mt-1 hidden text-xs text-slate-400 lg:block">正解 {correct}問／{total}問</p>
        </div>
        <div className={tile}>
          <p className="text-xs text-slate-500 lg:text-sm">今日</p>
          <p className="text-2xl font-bold tabular-nums lg:mt-1 lg:text-4xl">{todayCount}</p>
          <p className="mt-1 hidden text-xs text-slate-400 lg:block">今日解いた数</p>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 lg:p-5">
        <h2 className="text-sm font-bold text-rose-700">間違えた問題の復習</h2>
        <p className="text-xs text-rose-700/80">最後に解いたときに間違えた問題です。正解すると一覧から外れます。</p>
        <div className="flex flex-wrap gap-1.5">
          {(['all', ...FIELDS.map((f) => f.id)] as const).map((f) => {
            const n = wrongIds.filter((id) => f === 'all' || parseQuestionId(id)?.field === f).length
            return (
              <button
                key={f}
                aria-pressed={reviewField === f}
                onClick={() => setReviewField(f)}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${reviewField === f ? 'border-rose-500 bg-rose-500 text-white' : 'border-rose-200 bg-white text-rose-700'}`}
              >
                {f === 'all' ? 'すべて' : FIELDS.find((x) => x.id === f)!.name}（{n}）
              </button>
            )
          })}
        </div>
        <button
          disabled={wrongFiltered.length === 0}
          onClick={() => navigate(`/quiz?ids=${wrongFiltered.slice(0, 50).join(',')}`)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 py-3 font-bold text-white disabled:bg-rose-200"
        >
          <RotateCcw className="h-4 w-4" />
          {wrongFiltered.length === 0 ? '復習する問題はありません' : `${Math.min(50, wrongFiltered.length)}問を復習する`}
        </button>
      </section>

      {/* 記録が無いときは、空の案内（2列分）の横に記録の移行を置く */}
      <section className={`space-y-4 ${stats.length > 0 ? 'lg:col-span-3' : 'lg:col-span-2'}`}>
        <h2 className="text-sm font-bold text-slate-600">カテゴリ別の正答率</h2>
        {stats.length > 0 && (
        // 広い画面は2列。分野のカードは行数（カテゴリ数）がばらばらなので、行をそろえる grid だと短いカードの下が空く。
        // 左に非言語（12）＋構造的把握（2）、右に言語（7）＋英語（7）を縦に積んで、列の下端をそろえる。
        // スマホは contents で列の箱を消し、order で FIELDS の順（非言語・言語・英語・構造的把握）に並べる
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        {[['higengo', 'kozo'], ['gengo', 'english']].map((col) => (
          <div key={col.join('-')} className="contents lg:flex lg:flex-col lg:gap-6">
        {FIELDS.filter((f) => col.includes(f.id)).map((f) => {
          const rows = categoriesOf(f.id).map((c) => ({ c, s: stats.find((s) => s.field === f.id && s.category === c.id) }))
          if (!rows.some((r) => r.s)) return null
          return (
            <div key={f.id} className={`rounded-2xl border border-slate-200 bg-white p-4 lg:order-none lg:p-6 ${FIELD_ORDER[f.id]}`}>
              <h3 className="mb-3 font-bold lg:mb-4 lg:text-lg">{f.name}</h3>
              <ul className="space-y-2.5 lg:space-y-3">
                {rows.map(({ c, s }) => {
                  const rate = s ? s.correct / s.attempts : 0
                  return (
                    <li key={c.id}>
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-medium">{c.name}</span>
                        <span className="shrink-0 text-xs tabular-nums text-slate-500">
                          {s ? `${Math.round(rate * 100)}%（${s.correct}/${s.attempts}）・${s.solved}問・平均${formatDuration(s.avgMs)}` : '未挑戦'}
                        </span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                        {s && <div className={`h-full ${rateColor(rate)}`} style={{ width: `${rate * 100}%` }} />}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
          </div>
        ))}
        </div>
        )}
        {stats.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-400">まだ記録がありません。練習や模試を解くと、ここに集計されます。</p>}
      </section>

      {recent.length > 0 && (
        <section className="lg:col-span-2">
          <h2 className="mb-2 text-sm font-bold text-slate-600 lg:mb-3">最近の解答（20件）</h2>
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {recent.map((a, i) => (
              <li key={`${a.id}-${a.at}-${i}`} className="flex items-center gap-2 px-3 py-2 text-sm lg:gap-3 lg:px-5 lg:py-2.5">
                <span className={`font-bold ${a.correct ? 'text-emerald-600' : 'text-rose-500'}`}>{a.correct ? '○' : '×'}</span>
                <span className="min-w-0 flex-1 truncate">{stems.get(a.id)?.replace(/\n/g, ' ') ?? a.id}</span>
                <span className="hidden w-52 shrink-0 truncate text-xs text-indigo-700 lg:block xl:w-60" title={categoryLabel(a.id)}>{categoryLabel(a.id)}</span>
                <span className="shrink-0 text-xs tabular-nums text-slate-400 lg:w-40 lg:text-right">{formatDuration(a.timeMs)}・{formatDate(a.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`space-y-2 rounded-2xl border border-slate-200 bg-white p-4 lg:mt-8 lg:self-start lg:p-5 ${recent.length > 0 ? 'lg:sticky lg:top-24' : ''}`}>
        <h2 className="text-sm font-bold text-slate-600">記録の移行（エクスポート／インポート）</h2>
        <p className="text-xs text-slate-500">記録はいま開いているブラウザ（またはホーム画面のアプリ）にだけ保存されています。機種変更や、別のブラウザ・ホーム画面のアプリに移るときは、JSON ファイルに書き出して移った先で読み込んでください。</p>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={doExport} disabled={total === 0} className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-2.5 text-sm font-bold disabled:opacity-40">
            <Download className="h-4 w-4" />書き出す
          </button>
          <button onClick={() => fileInput.current?.click()} className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-2.5 text-sm font-bold">
            <Upload className="h-4 w-4" />読み込む
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void doImport(file)
          }}
        />
        {message && <p className={`text-sm ${message.ok ? 'text-emerald-700' : 'text-rose-600'}`}>{message.text}</p>}
        <button onClick={doClear} disabled={total === 0} className="flex items-center gap-1 pt-2 text-xs text-slate-400 disabled:opacity-40">
          <Trash2 className="h-3.5 w-3.5" />記録をすべて削除
        </button>
      </section>
    </div>
  )
}

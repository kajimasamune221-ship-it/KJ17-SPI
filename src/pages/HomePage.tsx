import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, CheckCircle2, ChevronRight, Plane, RotateCcw, Timer } from 'lucide-react'
import { FIELDS, categoriesOf } from '../data/categories'
import { statsByCategory, wrongQuestionIds } from '../lib/history'
import { useKnownQuestionIds } from '../lib/useKnownIds'
import { useOfflineStatus } from '../pwa'
import { useAttempts } from './HistoryPage'

const FIELD_COLOR: Record<string, string> = {
  higengo: 'bg-indigo-600',
  gengo: 'bg-emerald-600',
  english: 'bg-sky-600',
  kozo: 'bg-amber-500',
}

export default function HomePage() {
  const attempts = useAttempts()
  const stats = useMemo(() => statsByCategory(attempts), [attempts])
  const offline = useOfflineStatus()
  const known = useKnownQuestionIds()
  const wrong = useMemo(() => wrongQuestionIds(attempts, known), [attempts, known])
  const fieldRate = (field: string) => {
    const rows = stats.filter((s) => s.field === field)
    const n = rows.reduce((a, s) => a + s.attempts, 0)
    return n ? Math.round((rows.reduce((a, s) => a + s.correct, 0) / n) * 100) : null
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-xl font-bold">分野を選んで練習</h1>
        <p className="mt-1 text-sm text-slate-500">オフラインでも使えます。学習記録はこの端末に保存されます。</p>
      </section>

      {offline === 'ready' ? (
        <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          全問題をこの端末に保存済みです。飛行機の中など、Wi-Fi・電波の無い場所でもそのまま使えます。
        </p>
      ) : offline === 'preparing' ? (
        <section className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <h2 className="flex items-center gap-1.5 font-bold"><Plane className="h-4 w-4" />飛行機など電波の無い場所で使うには</h2>
          <ol className="mt-1.5 list-decimal space-y-0.5 pl-5">
            <li>通信できる場所で、このページを開いたまま少し待つ</li>
            <li>右上の表示が「機内モードOK」になれば準備完了</li>
            <li>スマホは「ホーム画面に追加」しておくと、保存データが消えにくく確実です</li>
          </ol>
        </section>
      ) : (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600">
          このブラウザはオフライン保存に対応していません。機内モードで使うには、Chrome や Safari などの新しいブラウザで開いてください。
        </p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map((f) => {
          const rate = fieldRate(f.id)
          return (
            <li key={f.id}>
              <Link
                to={`/field/${f.id}`}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300"
              >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white ${FIELD_COLOR[f.id]}`}>
                  {f.short}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{f.name}</span>
                  <span className="block text-xs text-slate-500">{f.description}</span>
                  <span className="mt-0.5 block text-xs text-slate-400">
                    {categoriesOf(f.id).length}カテゴリ{rate !== null && `・正答率 ${rate}%`}
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 text-slate-300" />
              </Link>
            </li>
          )
        })}
      </ul>

      <section className="grid gap-3 sm:grid-cols-3">
        <Link to="/mock" className="flex items-center gap-3 rounded-2xl bg-indigo-600 p-4 text-white shadow-sm hover:bg-indigo-700">
          <Timer className="h-6 w-6 shrink-0" />
          <span>
            <span className="block font-bold">模試モード</span>
            <span className="block text-xs text-indigo-100">テストセンター形式・1問ごとに制限時間</span>
          </span>
        </Link>
        <Link
          to={wrong.length ? `/quiz?ids=${wrong.slice(0, 50).join(',')}` : '/history'}
          className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700 hover:border-rose-300"
        >
          <RotateCcw className="h-6 w-6 shrink-0" />
          <span>
            <span className="block font-bold">間違えた問題の復習</span>
            <span className="block text-xs">{wrong.length ? `${wrong.length}問あります` : 'いまはありません'}</span>
          </span>
        </Link>
        <Link to="/history" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-indigo-300">
          <BarChart3 className="h-6 w-6 shrink-0 text-slate-500" />
          <span>
            <span className="block font-bold">学習記録</span>
            <span className="block text-xs text-slate-500">これまで {attempts.length}問 解答</span>
          </span>
        </Link>
      </section>
    </div>
  )
}

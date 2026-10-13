import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BarChart3, CheckCircle2, ChevronRight, Plane, RotateCcw, Timer } from 'lucide-react'
import { FIELDS, categoriesOf } from '../data/categories'
import { statsByCategory, wrongQuestionIds } from '../lib/history'
import { useKnownQuestionIds } from '../lib/useKnownIds'
import { inAppBrowserName, isIOS, isStandalone } from '../lib/platform'
import { useOfflineStatus, type OfflineStatus } from '../pwa'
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
        <p className="mt-1 text-sm text-slate-500">オフラインでも使えます。学習記録はこのブラウザに保存されます。</p>
      </section>

      <OfflineGuide status={offline} />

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

      {/* URL を配って使ってもらうので、非公式であることと学習記録の扱いをホームの下に書いておく */}
      <footer className="space-y-1.5 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
        <p>SPI は株式会社リクルートマネジメントソリューションズの登録商標です。このアプリは同社とは関係のない非公式の練習用アプリで、問題・解説はすべてオリジナルです。</p>
        <p>学習記録はこの端末のブラウザにだけ保存され、どこにも送信されません。</p>
      </footer>
    </div>
  )
}

/**
 * 機内モード（Wi-Fi・電波なし）で使うための案内。
 * 保存データは開いたブラウザ／ホーム画面のアプリごとに別なので、「機内でも同じ方法で開く」ことを常に伝える。
 * iPhone はホーム画面のアプリと Safari で保存場所が別なので、先にホーム画面に追加してからアイコンで準備してもらう。
 */
function OfflineGuide({ status }: { status: OfflineStatus }) {
  const ios = isIOS()
  const standalone = isStandalone()
  const inApp = inAppBrowserName()

  if (status === 'unsupported') {
    return (
      <p className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600">
        このブラウザではオフライン保存が使えません（プライベートブラウズ・シークレットモードでも使えないことがあります）。機内モードで使うには、通常のモードの Chrome や Safari で開いてください。
      </p>
    )
  }

  const notes: string[] = []
  if (inApp) notes.push(`${inApp} のアプリ内ブラウザで開いています。保存データがアプリに閉じて消えやすいので、Safari や Chrome で開き直してから準備してください。`)
  if (ios && !standalone) notes.push('iPhone・iPad は、ホーム画面に追加したアプリと Safari で保存場所が別です。Safari のタブのままだと、しばらく開かないと保存データが消えることもあります。先に「共有」→「ホーム画面に追加」をして、そのアイコンから開いて準備してください（学習記録は「学習記録」→「書き出す／読み込む」で移せます）。')

  if (status === 'ready') {
    return (
      <section className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        <p className="flex items-start gap-2 font-bold">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          全問題をこのブラウザに保存済みです。飛行機の中など、Wi-Fi・電波の無い場所でも使えます。
        </p>
        <p className="pl-6 text-xs">機内では、いま開いているのと同じ方法（同じブラウザ・同じホーム画面のアイコン）で開いてください。乗る前にもう一度開いて「機内モードOK」を確かめておくと安心です。</p>
        {notes.map((n) => (
          <p key={n} className="flex items-start gap-2 rounded-lg bg-white/70 px-3 py-2 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{n}
          </p>
        ))}
      </section>
    )
  }

  return (
    <section className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <h2 className="flex items-center gap-1.5 font-bold"><Plane className="h-4 w-4" />飛行機など電波の無い場所で使うには</h2>
      <ol className="list-decimal space-y-0.5 pl-5">
        {ios && !standalone && <li>「共有」→「ホーム画面に追加」をして、追加したアイコンから開く</li>}
        <li>通信できる場所で、このページを開いたまま少し待つ</li>
        <li>右上の表示が「機内モードOK」になれば準備完了</li>
        <li>機内でも同じ方法（同じブラウザ・同じホーム画面のアイコン）で開く</li>
      </ol>
      {notes.map((n) => (
        <p key={n} className="flex items-start gap-2 rounded-lg bg-white/70 px-3 py-2 text-xs">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{n}
        </p>
      ))}
      <p className="text-xs">1分以上たっても「機内モードOK」にならないときは、通信状態を確かめて
        <button onClick={() => window.location.reload()} className="mx-1 font-bold underline">再読み込み</button>
        してください。</p>
    </section>
  )
}

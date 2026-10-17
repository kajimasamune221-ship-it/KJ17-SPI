import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BarChart3, BookOpen, CalendarCheck, CheckCircle2, ChevronRight, Flame, GraduationCap, Layers, Plane, RotateCcw, Sparkles, Target, Timer } from 'lucide-react'
import { FIELDS, categoriesOf } from '../data/categories'
import { statsByCategory, wrongQuestionIds } from '../lib/history'
import { useKnownQuestionIds } from '../lib/useKnownIds'
import { inAppBrowserName, isIOS, isMacSafari, isStandalone } from '../lib/platform'
import { useOfflineStatus, type OfflineStatus } from '../pwa'
import { useMediaQuery } from '../lib/useMediaQuery'
import { useAttempts } from './HistoryPage'
import { readTodayLog, readTodaySettings, readTodayState, streakDays } from '../lib/today'

const FIELD_COLOR: Record<string, string> = {
  higengo: 'bg-indigo-600',
  gengo: 'bg-emerald-600',
  english: 'bg-sky-600',
  kozo: 'bg-amber-500',
}

/** 広い画面のカードで使う、分野ごとの縁取り・影の色（EGL のカードと同じく、触れると色がつく） */
const FIELD_HOVER: Record<string, string> = {
  higengo: 'sm:hover:border-indigo-300 sm:hover:shadow-indigo-100',
  gengo: 'sm:hover:border-emerald-300 sm:hover:shadow-emerald-100',
  english: 'sm:hover:border-sky-300 sm:hover:shadow-sky-100',
  kozo: 'sm:hover:border-amber-300 sm:hover:shadow-amber-100',
}

/**
 * 広い画面の横長のバー（スマホの一覧と同じく1行に1つ。カードを左右に並べることはしない）。
 * スマホより余白・アイコン・文字をひと回り大きくし、触れると色つきの影を出す
 */
const CARD = 'sm:gap-5 sm:px-6 sm:py-5 sm:transition-all sm:duration-300 sm:hover:shadow-lg'
const ICON = 'sm:h-12 sm:w-12'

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

  // 並びはスマホの順（案内 → 分野 → 模試など）。広い画面では案内を模試などの下へ回し、分野のカードを先に見せる。
  // CSS の order だとフォーカス順が見た目とずれるので、幅に合わせて置く場所そのものを変える
  const wide = useMediaQuery('(min-width: 640px)')
  return (
    <div className="flex flex-col gap-6 sm:gap-8 lg:gap-10">
      <section className="sm:hidden">
        <h1 className="text-xl font-bold">分野を選んで練習</h1>
        <p className="mt-1 text-sm text-slate-500">オフラインでも使えます。学習記録はこのブラウザに保存されます。</p>
      </section>

      {/* 広い画面の見出し（EGL のヒーローと同じ形）。問題数は「2,000問以上」まで書く（ちょうどの数は書かない） */}
      <section className="hidden py-4 text-center sm:block lg:py-8">
        <p className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-1.5 text-sm font-medium text-indigo-700">
          <Sparkles className="h-4 w-4" />SPI の練習問題
        </p>
        <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 lg:text-5xl">SPI練習ドリル</h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-500 lg:text-lg">
          非言語・言語・英語・構造的把握を、登録なしで練習できます。
          <br />
          オフラインでも使えます。学習記録はこのブラウザに保存されます。
        </p>
        <ul className="mt-6 flex flex-wrap justify-center gap-2 text-sm text-slate-600">
          <li className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5"><Layers className="h-4 w-4 text-indigo-500" />2,000問以上</li>
          <li className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5"><BookOpen className="h-4 w-4 text-emerald-600" />全問解説つき</li>
          <li className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5"><Plane className="h-4 w-4 text-sky-600" />機内モードでも使える</li>
        </ul>
      </section>

      {!wide && <OfflineGuide status={offline} />}

      <TodayCard />

      {/* はじめての人向けの入門編（章ごとの考え方を例題で説明する）。分野の一覧より先に見せる */}
      <Link
        to="/learn"
        className={`group flex items-center gap-3 rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-4 hover:border-indigo-300 ${CARD} sm:hover:shadow-indigo-100`}
      >
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white ${ICON}`}><GraduationCap className="h-6 w-6" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-indigo-950 sm:text-lg">はじめての人は入門編から</span>
          <span className="block text-xs text-indigo-900/70 sm:mt-1 sm:text-sm">推論・割合と比・二語の関係など、章ごとの考え方を例題で一歩ずつ説明します</span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-indigo-300 transition-transform sm:h-6 sm:w-6 sm:group-hover:translate-x-0.5" />
      </Link>

      <section className="space-y-3 sm:space-y-4">
        <div className="hidden sm:block">
          <h2 className="text-xl font-bold lg:text-2xl">分野を選んで練習</h2>
          <p className="mt-1 text-sm text-slate-500">分野を選ぶと、カテゴリ・難易度・出題数を決めて練習できます</p>
        </div>
        <ul className="grid gap-3 sm:gap-4">
          {FIELDS.map((f) => {
            const rate = fieldRate(f.id)
            const cats = categoriesOf(f.id)
            return (
              <li key={f.id} className="flex">
                <Link
                  to={`/field/${f.id}`}
                  className={`group flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300 ${CARD} ${FIELD_HOVER[f.id]}`}
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white ${FIELD_COLOR[f.id]} ${ICON} sm:text-xl`}>
                    {f.short}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold sm:text-lg">{f.name}</span>
                    <span className="block text-xs text-slate-500 sm:mt-1 sm:text-sm">{f.description}</span>
                    {/* 広い画面では、どんなカテゴリがあるかも少し見せる */}
                    <span className="mt-2.5 hidden flex-wrap gap-1.5 lg:flex">
                      {cats.slice(0, 6).map((c) => (
                        <span key={c.id} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{c.name}</span>
                      ))}
                      {cats.length > 6 && <span className="px-1 py-0.5 text-xs text-slate-400">ほか{cats.length - 6}</span>}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-400 sm:hidden">
                      {cats.length}カテゴリ{rate !== null && `・正答率 ${rate}%`}
                    </span>
                  </span>
                  {/* 広い画面では、カテゴリ数・正答率をバーの右端に縦に並べる */}
                  <span className="hidden shrink-0 flex-col items-end gap-1 text-sm text-slate-500 sm:flex">
                    <span className="inline-flex items-center gap-1"><Layers className="h-4 w-4 text-slate-400" />{cats.length}カテゴリ</span>
                    {rate !== null && <span className="inline-flex items-center gap-1"><Target className="h-4 w-4 text-slate-400" />正答率 {rate}%</span>}
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-slate-300 transition-transform sm:h-6 sm:w-6 sm:group-hover:translate-x-0.5" />
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {/* 模試・復習・学習記録も、横に並べず横長のバーを縦に積む */}
      <section className="grid gap-3 sm:gap-4">
        <Link to="/mock" className={`flex items-center gap-3 rounded-2xl bg-indigo-600 p-4 text-white shadow-sm hover:bg-indigo-700 ${CARD} sm:hover:shadow-indigo-200`}>
          <span className={`flex shrink-0 items-center justify-center sm:rounded-xl sm:bg-white/15 ${ICON}`}><Timer className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold sm:text-lg">模試モード</span>
            <span className="block text-xs text-indigo-100 sm:mt-1 sm:text-sm">テストセンター形式・1問ごとに制限時間</span>
          </span>
          <ChevronRight className="hidden h-6 w-6 shrink-0 text-indigo-200 sm:block" />
        </Link>
        <Link
          to={wrong.length ? `/quiz?ids=${wrong.slice(0, 50).join(',')}` : '/history'}
          className={`flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700 hover:border-rose-300 ${CARD} sm:hover:shadow-rose-100`}
        >
          <span className={`flex shrink-0 items-center justify-center sm:rounded-xl sm:bg-rose-100 ${ICON}`}><RotateCcw className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold sm:text-lg">間違えた問題の復習</span>
            <span className="block text-xs sm:mt-1 sm:text-sm">{wrong.length ? `${wrong.length}問あります` : 'いまはありません'}</span>
          </span>
          <ChevronRight className="hidden h-6 w-6 shrink-0 text-rose-300 sm:block" />
        </Link>
        <Link to="/history" className={`flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-indigo-300 ${CARD} sm:hover:shadow-slate-200`}>
          <span className={`flex shrink-0 items-center justify-center sm:rounded-xl sm:bg-slate-100 ${ICON}`}><BarChart3 className="h-6 w-6 text-slate-500" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold sm:text-lg">学習記録</span>
            <span className="block text-xs text-slate-500 sm:mt-1 sm:text-sm">これまで {attempts.length}問 解答</span>
          </span>
          <ChevronRight className="hidden h-6 w-6 shrink-0 text-slate-300 sm:block" />
        </Link>
      </section>

      {wide && <OfflineGuide status={offline} />}

      {/* URL を配って使ってもらうので、非公式であることと学習記録の扱いをホームの下に書いておく */}
      <footer className="space-y-1.5 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500 sm:pt-6">
        <p>SPI は株式会社リクルートマネジメントソリューションズの登録商標です。このアプリは同社とは関係のない非公式の練習用アプリで、問題・解説はすべてオリジナルです。</p>
        <p>学習記録はこの端末のブラウザにだけ保存され、どこにも送信されません。</p>
      </footer>
    </div>
  )
}

/** 今日のテスト（1日1セット）への入口。まだ・途中・済みで文言を変える */
function TodayCard() {
  const state = readTodayState()
  const streak = streakDays(readTodayLog())
  const count = state?.slots.length ?? readTodaySettings().count
  const answered = state?.items.length ?? 0
  const rate = answered ? Math.round((state!.items.filter((it) => it.correct).length / answered) * 100) : 0
  const sub = state?.done
    ? `今日は ${answered}問・正答率 ${rate}%。復習すべき単元を見る`
    : state && answered > 0
      ? `続きから（${answered}/${count}問）`
      : `${count}問。苦手な単元を多めに、正誤で難しさを変えながら出題`
  return (
    <Link
      to="/today"
      className={`group flex items-center gap-3 rounded-2xl border-2 p-4 ${state?.done ? 'border-emerald-200 bg-emerald-50 hover:border-emerald-300' : 'border-amber-200 bg-amber-50 hover:border-amber-300'} ${CARD}`}
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${state?.done ? 'bg-emerald-500' : 'bg-amber-500'} ${ICON}`}>
        {state?.done ? <CheckCircle2 className="h-6 w-6" /> : <CalendarCheck className="h-6 w-6" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-bold text-slate-900 sm:text-lg">
          今日のテスト
          {streak > 0 && <span className="inline-flex items-center gap-0.5 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-orange-600"><Flame className="h-3.5 w-3.5" />{streak}日連続</span>}
        </span>
        <span className="block text-xs text-slate-600 sm:mt-1 sm:text-sm">{sub}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-300 transition-transform sm:h-6 sm:w-6 sm:group-hover:translate-x-0.5" />
    </Link>
  )
}

/**
 * 機内モード（Wi-Fi・電波なし）で使うための案内。
 * 保存データは開いたブラウザ／ホーム画面のアプリごとに別なので、「機内でも同じ方法で開く」ことを常に伝える。
 * iPhone はホーム画面のアプリと Safari で保存場所が別なので、先にホーム画面に追加してからアイコンで準備してもらう。
 * Mac の Safari には「ホーム画面に追加」が無く、同じ役目の「Dockに追加」がある（Safari のタブのままでも使える）。
 */
const MAC_NOTE = 'Mac の Safari では、「共有」→「Dockに追加」で、Dock から開くアプリにもできます（macOS Sonoma 以降）。Dock のアプリは Safari と保存場所が別なので、追加したらネットにつながった状態で Dock のアイコンから開き、「機内モードOK」になるまで待って準備し直してください（学習記録は「学習記録」→「書き出す／読み込む」で移せます）。Safari のタブのままでも機内で使えますが、しばらくこのサイトを開かないと保存データが消えることがあるので、乗る前にもう一度開いて確かめてください。'

function OfflineGuide({ status }: { status: OfflineStatus }) {
  const ios = isIOS()
  const mac = isMacSafari()
  const standalone = isStandalone()
  const inApp = inAppBrowserName()
  const icon = mac ? ' Dock のアイコン' : 'ホーム画面のアイコン' // 「同じ Dock のアイコン」と英字の前を空ける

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
  if (mac && !standalone) notes.push(MAC_NOTE)

  if (status === 'ready') {
    return (
      <section className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        <p className="flex items-start gap-2 font-bold">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          全問題をこのブラウザに保存済みです。飛行機の中など、Wi-Fi・電波の無い場所でも使えます。
        </p>
        <p className="pl-6 text-xs">機内では、いま開いているのと同じ方法（同じブラウザ・同じ{icon}）で開いてください。乗る前にもう一度開いて「機内モードOK」を確かめておくと安心です。</p>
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
        {mac && !standalone && <li>（Dock から開くアプリにするときだけ）「共有」→「Dockに追加」をして、Dock のアイコンから開く</li>}
        <li>通信できる場所で、このページを開いたまま少し待つ</li>
        <li>右上の表示が「機内モードOK」になれば準備完了</li>
        <li>機内でも同じ方法（同じブラウザ・同じ{icon}）で開く</li>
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

import { Link, useLocation } from 'react-router-dom'
import { BarChart3, CalendarCheck, GraduationCap, Home, RefreshCw, Timer } from 'lucide-react'
import { useIsSessionActive } from '../lib/sessionGuard'
import OfflineBadge from './OfflineBadge'
import { usePendingUpdate } from '../pwa'

const navItems = [
  { path: '/', label: 'ホーム', icon: Home },
  { path: '/today', label: '今日のテスト', icon: CalendarCheck },
  { path: '/learn', label: '入門編', icon: GraduationCap },
  { path: '/mock', label: '模試', icon: Timer },
  { path: '/history', label: '学習記録', icon: BarChart3 },
]

/**
 * ヘッダーとメインで共通の幅。スマホでは画面いっぱい（左右 16px）、広い画面ではゆったり使う
 * （EGL と同じく max-w を大きめにとり、最大化したウィンドウでも左右が空きすぎないようにする）
 */
const CONTAINER = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 2xl:max-w-7xl'

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const updatePending = usePendingUpdate()
  // 解答中は下部メニューを隠す（うっかりタップで練習・模試を抜けないように）
  const inSession = useIsSessionActive()
  const isActive = (path: string) => (path === '/' ? location.pathname === '/' || location.pathname.startsWith('/field') : location.pathname.startsWith(path))

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className={`${CONTAINER} flex h-14 items-center justify-between sm:h-16`}>
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-8 w-8 sm:h-9 sm:w-9" />
            <span className="text-base font-bold tracking-tight sm:text-lg">SPI練習ドリル</span>
          </Link>
          <div className="flex items-center gap-2">
            <OfflineBadge />
            <nav className={`hidden items-center gap-1 ${inSession ? '' : 'sm:flex'}`}>
              {navItems.map(({ path, label, icon: Icon }) => (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors lg:px-4 ${
                    isActive(path) ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className={`${CONTAINER} pt-5 sm:pt-8 sm:pb-12 lg:pb-16 ${inSession ? 'pb-[calc(2.5rem+env(safe-area-inset-bottom))]' : 'pb-[calc(7rem+env(safe-area-inset-bottom))]'}`}>
        {updatePending && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-800">
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>新しい版があります。いまの問題を終えると自動で切り替わります。</span>
          </div>
        )}
        {children}
      </main>

      <nav
        hidden={inSession}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white sm:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="flex">
          {navItems.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                isActive(path) ? 'text-indigo-700' : 'text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}

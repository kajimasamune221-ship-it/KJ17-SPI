import { Loader2, Plane, WifiOff } from 'lucide-react'
import { useOfflineStatus, useOnline } from '../pwa'

/**
 * ヘッダー右上の小さな表示。飛行機など電波の無い場所へ行く前に、準備が済んだかどうかを確かめられるようにする。
 *  - 機内モードOK：全問題をこのブラウザ（またはホーム画面・Dock のアプリ）に保存済み（Service Worker 有効）
 *  - 準備中…：保存している途中（このまま通信できる場所で開いておく）
 *  - オフライン中：いま通信できない（保存済みのデータで動いている）
 */
export default function OfflineBadge() {
  const status = useOfflineStatus()
  const online = useOnline()
  if (status === 'unsupported') return null

  if (!online) {
    return (
      <span role="status" className="flex items-center gap-1 rounded-full bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-white">
        <WifiOff className="h-3.5 w-3.5" />オフライン中
      </span>
    )
  }
  if (status === 'ready') {
    return (
      <span role="status" title="全問題をこのブラウザに保存済みです。機内でも、いまと同じ方法（同じブラウザ・ホーム画面や Dock に追加したなら同じアイコン）で開けば使えます" className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
        <Plane className="h-3.5 w-3.5" />機内モードOK
      </span>
    )
  }
  return (
    <span role="status" title="問題をこのブラウザに保存しています。通信できる場所でこのまま開いておいてください" className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
      <Loader2 className="h-3.5 w-3.5 animate-spin" />オフライン準備中…
    </span>
  )
}

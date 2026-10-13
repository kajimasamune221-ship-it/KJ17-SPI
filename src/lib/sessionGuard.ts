import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import { useBlocker, type BlockerFunction } from 'react-router-dom'

/**
 * 解答中（練習・模試）の画面を守る。
 *  - 解答中は下部メニューを隠し、うっかりタップで中断しないようにする
 *  - 戻る操作やリンクで画面を離れようとしたら確認する。確認後は onConfirmLeave（結果の表示など）を呼ぶ
 *  - タブを閉じる・再読み込みするときもブラウザの確認を出す
 */
/** ルーターの basename（BASE_URL の末尾の / を除いたもの。ルート直下なら空文字） */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

let active = 0
const listeners = new Set<() => void>()
const emit = () => { for (const fn of listeners) fn() }

/** 解答中の画面があるかどうか（Layout が下部メニューを隠すのに使う） */
export function useIsSessionActive(): boolean {
  return useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => { listeners.delete(fn) } },
    () => active > 0,
  )
}

interface GuardOptions {
  /** 解答中の画面を開いているか（下部メニューを隠す） */
  active: boolean
  /** 離れるときに確認するか（1問も解いていなければ確認しない、など） */
  block: boolean
  message: string
  /** 確認して離れるときに呼ぶ。渡さなければ、そのまま移動先へ進む */
  onConfirmLeave?: () => void
}

export function useSessionGuard({ active: isActive, block, message, onConfirmLeave }: GuardOptions) {
  const leaving = useRef(false)
  const onLeave = useRef(onConfirmLeave)
  useEffect(() => { onLeave.current = onConfirmLeave })

  useEffect(() => {
    if (!isActive) return
    active += 1
    emit()
    return () => { active -= 1; emit() }
  }, [isActive])

  const lastAction = useRef<string>('PUSH')
  // 止めたときの「解答中の画面」の URL（ルーターの状態から取る。戻る操作のあと、ブラウザの履歴がここへ戻り終わったかを見る）
  const sessionPath = useRef('')
  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation, historyAction }) => {
      const blocked = block && !leaving.current && (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search)
      if (blocked) {
        lastAction.current = historyAction
        sessionPath.current = `${BASE}${currentLocation.pathname}${currentLocation.search}`
      }
      return blocked
    },
    [block],
  )
  const blocker = useBlocker(shouldBlock)

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    let cancelled = false
    let timer = 0
    const decide = () => {
      if (cancelled) return
      if (!window.confirm(message)) {
        blocker.reset()
        return
      }
      leaving.current = true
      if (onLeave.current) {
        blocker.reset()
        onLeave.current()
      } else {
        blocker.proceed()
      }
    }
    // 戻る操作（POP）を止めると、ルーターがブラウザの履歴を非同期に元へ戻す。
    // 戻り終わる前に結果画面へ replace すると別の履歴を書き換えてしまうので、URL が元に戻るのを待ってから確認する
    if (lastAction.current === 'POP') {
      const started = performance.now()
      const waitBack = () => {
        if (cancelled) return
        if (window.location.pathname + window.location.search === sessionPath.current || performance.now() - started > 3000) decide()
        else timer = window.setTimeout(waitBack, 20)
      }
      waitBack()
    } else {
      decide()
    }
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [blocker, message])

  useEffect(() => {
    if (!block) return
    const handler = (e: BeforeUnloadEvent) => {
      // 自分から離れる途中（結果画面へ進んだあとの更新の再読み込みなど）は確認しない
      if (leaving.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [block])

  /** 自分から画面を移るとき（結果画面へ進むなど）は先にこれを呼ぶ */
  return useCallback(() => { leaving.current = true }, [])
}

import { useSyncExternalStore } from 'react'

/**
 * メディアクエリに合っているかを返す（画面幅が変わると再描画する）。
 * CSS の order で並べ替えるとキーボードのフォーカス順と見た目がずれるので、置き場所そのものを幅で変えたいときに使う
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', onChange)
      return () => m.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

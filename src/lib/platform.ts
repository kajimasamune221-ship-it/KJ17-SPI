/**
 * 開いている環境の判定（機内モードの案内を出し分けるため）。
 * 保存データ（問題のキャッシュ・学習記録）は「端末」ではなく、開いたブラウザ／ホーム画面のアプリごとに別々に持つ。
 */
export function isIOS(): boolean {
  const ua = navigator.userAgent
  // iPadOS は Mac として名乗るので、タッチ対応で見分ける
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

/** Mac の Safari か（「共有」に「ホーム画面に追加」は無く、代わりに「Dockに追加」がある） */
export function isMacSafari(): boolean {
  const ua = navigator.userAgent
  if (!/Macintosh/.test(ua) || navigator.maxTouchPoints > 1) return false
  // Chrome・Edge・Firefox なども UA に Safari を含むので、Safari だけが持つ Version/ と、ほかのブラウザの名前で見分ける
  return /Version\/[\d.]+.*Safari\//.test(ua) && !/Chrome|Chromium|Edg\/|OPR\/|Firefox/.test(ua)
}

/** ホーム画面（Mac は Dock）に追加したアプリとして開いているか */
export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

/** LINE・Facebook・Instagram などのアプリ内ブラウザか（保存データがそのアプリに閉じ、消されやすい） */
export function inAppBrowserName(): string | null {
  const ua = navigator.userAgent
  if (/ Line\//i.test(ua)) return 'LINE'
  if (/FBAN|FBAV/.test(ua)) return 'Facebook'
  if (/Instagram/.test(ua)) return 'Instagram'
  return null
}

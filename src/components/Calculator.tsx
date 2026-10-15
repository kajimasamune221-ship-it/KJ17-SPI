import { useEffect, useRef, useState } from 'react'
import { Calculator as CalcIcon, X } from 'lucide-react'

type Op = '+' | '−' | '×' | '÷'

function apply(a: number, b: number, op: Op): number {
  switch (op) {
    case '+': return a + b
    case '−': return a - b
    case '×': return a * b
    case '÷': return b === 0 ? NaN : a / b
  }
}

function format(n: number): string {
  if (!Number.isFinite(n)) return 'エラー'
  const r = Math.round(n * 1e10) / 1e10
  return String(r)
}

/** 電卓の状態。画面の幅で見せ方（右下に浮かせる／列に組み込む）を切り替えても、計算途中の値が消えないよう呼び出し側で持つ */
export interface CalculatorState {
  open: boolean
  setOpen: (open: boolean) => void
  display: string
  op: Op | null
  input: (d: string) => void
  operate: (next: Op | null) => void
  clear: () => void
  back: () => void
}

export function useCalculator(): CalculatorState {
  const [open, setOpen] = useState(false)
  const [display, setDisplay] = useState('0')
  const [acc, setAcc] = useState<number | null>(null)
  const [op, setOp] = useState<Op | null>(null)
  const [fresh, setFresh] = useState(true)

  const input = (d: string) => {
    if (display === 'エラー' || fresh) {
      setDisplay(d === '.' ? '0.' : d)
      setFresh(false)
      return
    }
    if (d === '.' && display.includes('.')) return
    if (display.replace(/[-.]/g, '').length >= 12) return
    setDisplay(display === '0' && d !== '.' ? d : display + d)
  }
  const operate = (next: Op | null) => {
    const cur = Number(display)
    let value = cur
    if (acc !== null && op && !fresh) value = apply(acc, cur, op)
    else if (acc !== null && fresh) value = acc
    setDisplay(format(value))
    setAcc(next ? value : null)
    setOp(next)
    setFresh(true)
  }
  const clear = () => { setDisplay('0'); setAcc(null); setOp(null); setFresh(true) }
  const back = () => { if (!fresh) setDisplay(display.length > 1 ? display.slice(0, -1) : '0') }

  return { open, setOpen, display, op, input, operate, clear, back }
}

function Keypad({ calc, keyHeight }: { calc: CalculatorState; keyHeight: string }) {
  const key = `${keyHeight} rounded-lg text-lg font-medium active:scale-95`
  return (
    <>
      <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
        <span>電卓{calc.op ? `（${calc.op}）` : ''}</span>
        <button onClick={() => calc.setOpen(false)} aria-label="電卓を閉じる" className="-mr-2 flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-700"><X className="h-5 w-5" /></button>
      </div>
      <div aria-live="polite" className="mb-2 truncate rounded-lg bg-slate-900 px-3 py-2 text-right text-2xl tabular-nums text-white">{calc.display}</div>
      <div className="grid grid-cols-4 gap-1.5">
        <button className={`${key} bg-rose-500 text-white`} onClick={calc.clear} aria-label="クリア">C</button>
        <button className={`${key} bg-slate-600 text-white`} onClick={calc.back} aria-label="1文字消す">←</button>
        <button className={`${key} bg-amber-500 text-white`} onClick={() => calc.operate('÷')}>÷</button>
        <button className={`${key} bg-amber-500 text-white`} onClick={() => calc.operate('×')}>×</button>
        {['7', '8', '9'].map((d) => <button key={d} className={`${key} bg-slate-700 text-white`} onClick={() => calc.input(d)}>{d}</button>)}
        <button className={`${key} bg-amber-500 text-white`} onClick={() => calc.operate('−')}>−</button>
        {['4', '5', '6'].map((d) => <button key={d} className={`${key} bg-slate-700 text-white`} onClick={() => calc.input(d)}>{d}</button>)}
        <button className={`${key} bg-amber-500 text-white`} onClick={() => calc.operate('+')}>+</button>
        {['1', '2', '3'].map((d) => <button key={d} className={`${key} bg-slate-700 text-white`} onClick={() => calc.input(d)}>{d}</button>)}
        <button className={`${key} row-span-2 h-auto bg-indigo-500 text-white`} onClick={() => calc.operate(null)}>=</button>
        <button className={`${key} col-span-2 bg-slate-700 text-white`} onClick={() => calc.input('0')}>0</button>
        <button className={`${key} bg-slate-700 text-white`} onClick={() => calc.input('.')}>.</button>
      </div>
    </>
  )
}

/**
 * WEB テスティングを想定した簡易電卓（四則演算のみ）。
 *
 * variant="floating"（スマホ・タブレット）：画面右下に開閉できる形で浮かせる。
 *   開いている間はページの末尾に同じ高さの余白を足し、問題文・選択肢をスクロールで電卓の上へ逃がせるようにする。画面の末尾に置いて使う。
 * variant="docked"（広い画面）：選択肢の下（問題の縦1列の中）にそのまま置く。問題文・選択肢に重ならない。
 * 両方を同じ state で描き、幅に合わせてどちらか一方だけを見せる（floating は lg 未満、docked は lg 以上）。
 */
export default function Calculator({ calc, variant }: { calc: CalculatorState; variant: 'floating' | 'docked' }) {
  // 開閉でボタンと電卓が入れ替わるので、キーボードの位置を見失わないようにフォーカスを移す。
  // 広い画面（docked）では、開いた電卓が画面の下にはみ出さないようにスクロールして見せる。
  // floating と docked は同じ state で両方描かれ、見えていない方（display:none）への focus・scroll は何も起きない
  const groupRef = useRef<HTMLDivElement>(null)
  const openRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(calc.open)
  useEffect(() => {
    if (calc.open && !wasOpen.current) {
      groupRef.current?.focus({ preventScroll: true })
      if (variant === 'docked') groupRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    } else if (!calc.open && wasOpen.current) {
      openRef.current?.focus({ preventScroll: true })
    }
    wasOpen.current = calc.open
  }, [calc.open, variant])

  if (variant === 'docked') {
    if (!calc.open) {
      return (
        <button
          ref={openRef}
          onClick={() => calc.setOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white py-3 text-sm font-bold text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-800"
          aria-label="電卓を開く"
        >
          <CalcIcon className="h-5 w-5" />電卓を開く
        </button>
      )
    }
    return (
      <div ref={groupRef} tabIndex={-1} role="group" aria-label="電卓" className="w-full rounded-2xl bg-slate-800 p-3 shadow-md outline-none">
        <Keypad calc={calc} keyHeight="h-10" />
      </div>
    )
  }

  if (!calc.open) {
    return (
      <>
        {/* 閉じたボタンが最後の選択肢・「次の問題へ」に重ならないよう、その分の余白を足す */}
        <div aria-hidden className="h-16 lg:hidden" />
        <button
          ref={openRef}
          onClick={() => calc.setOpen(true)}
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-white shadow-lg sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] lg:hidden"
          aria-label="電卓を開く"
        >
          <CalcIcon className="h-6 w-6" />
        </button>
      </>
    )
  }

  return (
    <>
      <div aria-hidden className="h-96 lg:hidden" />
      <div ref={groupRef} tabIndex={-1} role="group" aria-label="電卓" className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 w-64 rounded-2xl bg-slate-800 p-3 shadow-2xl outline-none sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] lg:hidden">
        <Keypad calc={calc} keyHeight="h-11" />
      </div>
    </>
  )
}

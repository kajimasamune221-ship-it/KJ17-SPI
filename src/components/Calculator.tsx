import { useState } from 'react'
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

/**
 * WEB テスティングを想定した簡易電卓（四則演算のみ）。画面右下に開閉できる形で置く。
 * 開いている間はページの末尾に同じ高さの余白を足し、問題文・選択肢をスクロールで電卓の上へ逃がせるようにする。
 * 画面の末尾に置いて使う。
 */
export default function Calculator() {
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

  if (!open) {
    return (
      <>
        {/* 閉じたボタンが最後の選択肢・「次の問題へ」に重ならないよう、その分の余白を足す */}
        <div aria-hidden className="h-16" />
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-white shadow-lg sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]"
          aria-label="電卓を開く"
        >
          <CalcIcon className="h-6 w-6" />
        </button>
      </>
    )
  }

  const key = 'h-11 rounded-lg text-lg font-medium active:scale-95'
  return (
    <>
      <div aria-hidden className="h-96" />
      <div role="group" aria-label="電卓" className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 w-64 rounded-2xl bg-slate-800 p-3 shadow-2xl sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
          <span>電卓{op ? `（${op}）` : ''}</span>
          <button onClick={() => setOpen(false)} aria-label="電卓を閉じる" className="-mr-2 flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <div aria-live="polite" className="mb-2 truncate rounded-lg bg-slate-900 px-3 py-2 text-right text-2xl tabular-nums text-white">{display}</div>
        <div className="grid grid-cols-4 gap-1.5">
          <button className={`${key} bg-rose-500 text-white`} onClick={clear} aria-label="クリア">C</button>
          <button className={`${key} bg-slate-600 text-white`} onClick={back} aria-label="1文字消す">←</button>
          <button className={`${key} bg-amber-500 text-white`} onClick={() => operate('÷')}>÷</button>
          <button className={`${key} bg-amber-500 text-white`} onClick={() => operate('×')}>×</button>
          {['7', '8', '9'].map((d) => <button key={d} className={`${key} bg-slate-700 text-white`} onClick={() => input(d)}>{d}</button>)}
          <button className={`${key} bg-amber-500 text-white`} onClick={() => operate('−')}>−</button>
          {['4', '5', '6'].map((d) => <button key={d} className={`${key} bg-slate-700 text-white`} onClick={() => input(d)}>{d}</button>)}
          <button className={`${key} bg-amber-500 text-white`} onClick={() => operate('+')}>+</button>
          {['1', '2', '3'].map((d) => <button key={d} className={`${key} bg-slate-700 text-white`} onClick={() => input(d)}>{d}</button>)}
          <button className={`${key} row-span-2 h-auto bg-indigo-500 text-white`} onClick={() => operate(null)}>=</button>
          <button className={`${key} col-span-2 bg-slate-700 text-white`} onClick={() => input('0')}>0</button>
          <button className={`${key} bg-slate-700 text-white`} onClick={() => input('.')}>.</button>
        </div>
      </div>
    </>
  )
}

export type Field = 'gengo' | 'higengo' | 'english' | 'kozo'

export interface Question {
  id: string // 例: "hg-suiron-001"
  field: Field
  category: string
  difficulty: 1 | 2 | 3
  passage?: string // 組問・長文の共通本文
  groupId?: string // 組問のグループ
  stem: string
  choices: string[]
  answer: number // 0始まりindex
  explanation: string
  tips?: string
  /** 解説に添える図（ベン図・線分図など）。図が理解を助ける問題にだけ付ける */
  figures?: Figure[]
}

/**
 * 解説の図。画像ファイルは使わず、数値とラベルだけを持ち、画面で SVG・HTML として描く（機内モードでもそのまま出る）。
 *  - venn：ベン図（集合2つ・3つ）。regions のキーは入っている集合の記号（a・b・c の組合せ）、none はどれにも入らない部分
 *  - bar ：線分図。行ごとに全体を部分に分けて並べる（同じ図の行は同じ縮尺）
 *  - tree：樹形図。場合の数・確率で、場合分けを左から右へ枝分かれさせて書き出す
 *  - line：数直線。推論の発言の範囲・順位・位置を、共通の目盛りの上に行ごとに重ねる
 *  - flow：お金の流れ。代金精算で、誰が誰にいくら払うかを矢印で示す
 *  - league：勝敗表（総当たり戦の星取表）。○・×・△ を縦横に書き、右端に勝敗の数を出す
 *  - table：表。推論の場合分けの候補・対応表・席の並び・発言の真偽などを行と列で整理し、消える行・答えの行に印を付ける
 */
export type Figure = VennFigure | BarFigure | TreeFigure | LineFigure | FlowFigure | LeagueFigure | TableFigure

/** 図の中で目立たせる（accent：答えに関わる部分）・薄くする（muted：除外した場合など） */
export type FigureTone = 'accent' | 'muted'

export type VennRegion = 'a' | 'b' | 'c' | 'ab' | 'ac' | 'bc' | 'abc' | 'none'

export interface VennFigure {
  type: 'venn'
  /** 全体の名前（例：「来場者 100%」） */
  universe?: string
  /** 集合の名前（2つまたは3つ） */
  sets: [string, string] | [string, string, string]
  /** 各部分に書く値（例：「15%」「x人」）。書かない部分は空欄 */
  regions: Partial<Record<VennRegion, string>>
  /** 色を付けて目立たせる部分（答えの部分など） */
  highlight?: VennRegion[]
  caption?: string
}

export interface BarFigure {
  type: 'bar'
  rows: {
    label?: string
    /** 行の右に書く合計（例：「240人」） */
    total?: string
    parts: {
      /** 長さ（同じ図のすべての行で同じ縮尺） */
      value: number
      text: string
      /** accent：目立たせる部分 */
      tone?: 'accent' | 'muted'
      /** 進む向き（速さの図で、出発点から進む向きに矢印を付ける） */
      arrow?: 'right' | 'left'
    }[]
  }[]
  caption?: string
}

export interface TreeNode {
  /** 枝の先に書く文字（例：「b」「表」「A勝 2/3」）。短く */
  label: string
  /** 次の段の枝。ないときはここで終わり（葉） */
  children?: TreeNode[]
  tone?: FigureTone
  /** 葉の右に書く結果（例：「4/27」「○」）。どの深さの葉でも右端の列にそろえて書く */
  note?: string
}

export interface TreeFigure {
  type: 'tree'
  /** 段ごとの見出し（左の段から。例：「1枚目」「2枚目」）。葉に note があれば、最後に note の列の見出し（例：「確率」）も1つ足せる */
  levels?: string[]
  /** 1段目の枝（深さは4段まで・葉は30個まで） */
  nodes: TreeNode[]
  /** 最後の枝のあとに書く補足（例：「Aがc・dのときも同様に3通りずつ」） */
  more?: string
  caption?: string
}

export interface LineFigure {
  type: 'line'
  /** 目盛りの左端・右端の値 */
  min: number
  max: number
  /** 目盛りの数の単位（例：「人」）。目盛りの右端に1回だけ書く */
  unit?: string
  /** 数を書く目盛り。省略すると、範囲の端と点の位置に目盛りを打つ */
  ticks?: number[]
  /** 発言などの範囲。1つが1行で、すべての行が下の目盛りを共有する */
  ranges?: {
    /** 行の左に書く名前（例：「X 51人以上」）。8文字くらいまで */
    label: string
    /** 範囲の左端。null は左へ限りなく続く（「〜以下」） */
    from: number | null
    /** 範囲の右端。null は右へ限りなく続く（「〜以上」）。from と同じ値なら1点 */
    to: number | null
    /** true：端を含まない（白丸。「より大きい」「未満」） */
    fromOpen?: boolean
    toOpen?: boolean
    tone?: FigureTone
  }[]
  /** 目盛りの上に打つ点（例：反例の「52人」） */
  points?: { at: number; label: string; tone?: FigureTone }[]
  caption?: string
}

export interface FlowFigure {
  type: 'flow'
  /** 人の名前（2〜6人）。左からこの順に並べる。矢印は人の上に回して描き、ほかの矢印と交差するものは下に回す */
  people: string[]
  /** お金の受け渡し（from が to に amount を払う） */
  transfers: { from: string; to: string; amount: string; tone?: FigureTone }[]
  /** 人の下に書くメモ（例：「払った\n13,800円\n＋7,800円」）。\n で改行。1行が列の幅（画面幅 ÷ 人数）に収まらないときは、図の下に「名前 メモ」の形でまとめて並べる */
  notes?: { person: string; text: string }[]
  caption?: string
}

export interface LeagueFigure {
  type: 'league'
  /** チーム・人の名前（3〜6。スマホの幅に収めるため。名前は4文字まで）。上から（左から）この順に並べる */
  teams: string[]
  /**
   * results[i][j] は teams[i] から見た teams[j] との結果：'○' 勝ち・'×' 負け・'△' 引き分け・'' まだ決まらない（空欄）。
   * 自分どうし（i ＝ j）は '－'。i から見て ○ なら j から見て ×（△ どうし・空欄どうし）になるようにそろえる
   */
  results: string[][]
  /** 右端の勝敗の数（○・×・△ を数えて出す。空欄のある行は「?」）。false で出さない */
  totals?: boolean
  /** 目立たせるチーム（答えのチームなど） */
  highlight?: string[]
  /** 目立たせる試合（[チーム, 相手]。追加の条件で決まった試合など。両側のますに色を付ける） */
  accent?: [string, string][]
  caption?: string
}

export interface TableFigure {
  type: 'table'
  /** 列の見出し（2〜8列） */
  columns: string[]
  /** 行（1〜12行）。cells は列と同じ数。tone：accent＝答えの行（色を付ける）・muted＝条件に合わず消える行（薄く・取り消し線） */
  rows: { cells: string[]; tone?: FigureTone }[]
  /** 1列目を行の見出しとして太字にする */
  rowHeader?: boolean
  caption?: string
}

/**
 * 入門編（カテゴリごとの考え方を、例題〈類題〉を使って超初心者向けに説明するチュートリアル）。
 * src/data/tutorials/<field>/<category>.json に 1 カテゴリ 1 ファイルで置く。本文はすべて RichText（改行 \n・空行で段落・Markdown の表）
 */
export interface Tutorial {
  field: Field
  category: string // ファイル名と一致
  /** ひとことで言うと（1〜2文）。章の見出しの下に大きく出す */
  lead: string
  /** 本番ではどんな形で出るか（出題のされ方・1問にかけられる時間のめやす・よく出る形）。2〜4文 */
  about: string
  /** 考え方を、やさしい順に 3〜5 個。それぞれに例題を付けられる（章全体で例題は 2〜4 問） */
  lessons: TutorialLesson[]
  /** よくあるまちがい（3〜5個）。1つ1〜2文 */
  pitfalls: string[]
  /** まとめ（覚えておくこと。3〜6個）。1つ1文 */
  summary: string[]
  /**
   * ★1〜★3 の問題（本番の難しさの段階ごとに1問ずつ、やさしい順）。考え方を読んだあとに、
   * 同じ考え方で問題がどう難しくなるかを、解きながら見てもらう
   */
  levels?: TutorialLevel[]
}

export interface TutorialLevel {
  /** 難しさ（★の数。練習の難易度 1〜3 と同じ） */
  level: 1 | 2 | 3
  /** この難しさの問題の特徴：1つ前の段階から何が増えると難しくなるか（★1 は基本の形）。1〜2文 */
  about: string
  /** その難しさの例題（id は "tut-<接頭辞>-<category>-l<level>"） */
  example: TutorialExample
}

export interface TutorialLesson {
  /** 見出し（例：「割合は『くらべる量 ÷ もとにする量』」）。番号は画面が付ける */
  title: string
  /** 説明。身近なたとえから入り、むずかしい言葉は使ったらすぐ言いかえる */
  body: string
  /** 説明に添える図（Question.figures と同じ型・同じ検査） */
  figures?: Figure[]
  /** この考え方を使う例題 */
  example?: TutorialExample
}

export interface TutorialExample {
  /** "tut-<接頭辞>-<category>-N"（N は章の中で 1 から順に）。★1〜★3 の問題は "tut-<接頭辞>-<category>-l1" など */
  id: string
  /** 長文・表など、設問の前に読む本文 */
  passage?: string
  stem: string
  choices: string[]
  answer: number // 0 始まり index
  /** 解き方の手順（3〜6個）。1つの手順に1つのことだけ。式と計算は省略せずに書く。「手順1」などの見出しは画面が付ける */
  steps: string[]
  /** 解き方に添える図 */
  figures?: Figure[]
  /** 解いたあとのひとこと（この例題で覚えてほしいこと）。1〜2文 */
  point?: string
}

export interface CategoryInfo {
  id: string
  field: Field
  name: string
  description: string
}

export interface FieldInfo {
  id: Field
  name: string
  short: string
  description: string
}

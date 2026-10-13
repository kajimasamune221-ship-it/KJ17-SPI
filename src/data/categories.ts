import type { CategoryInfo, Field, FieldInfo } from '../lib/types'

/** 分野。並び順はホーム画面の表示順 */
export const FIELDS: FieldInfo[] = [
  { id: 'higengo', name: '非言語', short: '非', description: '推論・割合・速さ・確率など数理的な思考力' },
  { id: 'gengo', name: '言語', short: '言', description: '語彙・文の構成・長文の読解力' },
  { id: 'english', name: '英語', short: '英', description: '語彙・文法・英文読解（オプション検査）' },
  { id: 'kozo', name: '構造的把握', short: '構', description: '問題の構造の共通性を見抜く力（オプション検査）' },
]

/** 問題IDの接頭辞。例: hg-suiron-001 */
export const FIELD_PREFIX: Record<Field, string> = {
  gengo: 'gg',
  higengo: 'hg',
  english: 'en',
  kozo: 'kz',
}

/**
 * カテゴリ一覧。id は src/data/questions/<field>/<id>.json のファイル名と一致させる。
 * 構成は docs/research.md の調査結果にもとづく。
 */
export const CATEGORIES: CategoryInfo[] = [
  // 非言語
  { id: 'suiron', field: 'higengo', name: '推論', description: '順位・位置・内訳・発言の正誤など、条件から確実にいえることを判断する' },
  { id: 'wariai', field: 'higengo', name: '割合と比', description: '全体と部分、比の配分、増減率' },
  { id: 'sonneki', field: 'higengo', name: '損益算', description: '原価・定価・売価と利益' },
  { id: 'waribiki', field: 'higengo', name: '割引・料金', description: '団体割引・回数券・条件付き料金の計算' },
  { id: 'seisan', field: 'higengo', name: '代金精算', description: '立て替えと貸し借りの精算' },
  { id: 'bunkatsu', field: 'higengo', name: '分割払い', description: '頭金と分割払い、支払総額に対する割合' },
  { id: 'hayasa', field: 'higengo', name: '速さ', description: '速さ・時間・距離、出会い算・追いかけ算・時刻表' },
  { id: 'shigoto', field: 'higengo', name: '仕事算', description: '全体を1とおく作業量・水槽の問題' },
  { id: 'shugo', field: 'higengo', name: '集合', description: 'ベン図・表による重なりの人数' },
  { id: 'baai', field: 'higengo', name: '場合の数', description: '順列・組合せ・条件付きの数え上げ' },
  { id: 'kakuritsu', field: 'higengo', name: '確率', description: 'さいころ・くじ・玉の取り出し、余事象' },
  { id: 'hyo', field: 'higengo', name: '表の読み取り', description: '表・資料から必要な数値を拾って計算する' },
  // 言語
  { id: 'nigo', field: 'gengo', name: '二語の関係', description: '同意・反意・包含・役割・原料・並列など、二語の関係を見抜く' },
  { id: 'goku-imi', field: 'gengo', name: '語句の意味', description: '説明文に合う語句を選ぶ' },
  { id: 'goku-yoho', field: 'gengo', name: '語句の用法', description: '下線部と同じ意味・用法で使われている文を選ぶ' },
  { id: 'jukugo', field: 'gengo', name: '熟語の成り立ち', description: '二字熟語の構成（似た意味・反対・修飾・目的・主述）を見分ける' },
  { id: 'narabekae', field: 'gengo', name: '文の並べ替え', description: '語句や文を意味の通る順に並べる' },
  { id: 'kuran', field: 'gengo', name: '空欄補充', description: '文脈に合う語句・接続語を補う' },
  { id: 'chobun', field: 'gengo', name: '長文読解', description: '本文の趣旨・内容の正誤・語句の働きを読み取る' },
  // 英語
  { id: 'douigo', field: 'english', name: '同意語', description: '意味が最も近い語を選ぶ' },
  { id: 'hanigo', field: 'english', name: '反意語', description: '意味が反対の語を選ぶ' },
  { id: 'eiei', field: 'english', name: '英英辞書', description: '英語の定義文に合う語を選ぶ' },
  { id: 'kuran', field: 'english', name: '空欄補充', description: '文法・語法・文脈に合う語句を選ぶ' },
  { id: 'gobun', field: 'english', name: '誤文訂正', description: '英文の誤っている箇所を選ぶ' },
  { id: 'wabun', field: 'english', name: '和文英訳', description: '日本文の意味に最も近い英文を選ぶ' },
  { id: 'chobun', field: 'english', name: '長文読解', description: '英文を読んで内容に関する問いに答える' },
  // 構造的把握
  { id: 'higengo-kozo', field: 'kozo', name: '非言語（文章題の構造）', description: '解き方の構造が同じ文章題の組を選ぶ' },
  { id: 'gengo-kozo', field: 'kozo', name: '言語（文の分類）', description: '文どうしの論理関係で2つと3つのグループに分ける' },
]

export function categoriesOf(field: Field): CategoryInfo[] {
  return CATEGORIES.filter((c) => c.field === field)
}

export function findCategory(field: Field, id: string): CategoryInfo | undefined {
  return CATEGORIES.find((c) => c.field === field && c.id === id)
}

export function fieldInfo(field: Field): FieldInfo {
  return FIELDS.find((f) => f.id === field)!
}

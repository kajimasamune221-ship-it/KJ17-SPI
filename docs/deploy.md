# 配信設計（kj17-spi.kajims.com）

公開先は **https://kj17-spi.kajims.com/**（サブドメイン直下）。いまは**ローカルで設計・検証する段階**で、本番へのデプロイはまだしていない。

## 1. 構成

```
ブラウザ ──HTTPS──▶ エッジ Caddy（80/443・TLS 終端。別プロジェクトで運用中）
                        │  docker ネットワーク "edge"
                        ▼
                  kj17-spi-web（このリポジトリの Caddy コンテナ・:80）
                        │
                        └─ /srv … npm run build の成果物（静的ファイルのみ）
```

- サーバー側の処理・API・DB はない。学習記録は端末の localStorage にだけ保存する
- KJ06-KSD（kj06-ksd.kajims.com）と同じく、アプリのコンテナはホストにポートを公開せず、エッジ Caddy から `edge` ネットワーク越しにだけ到達できる
- コンテナ内 Caddy の設定は `deploy/Caddyfile`。キャッシュ規則とセキュリティヘッダはここで決める

### キャッシュ規則（`deploy/Caddyfile`）

| パス | Cache-Control | 理由 |
| --- | --- | --- |
| `/assets/*`（実在するファイル） | `public, max-age=31536000, immutable` | ファイル名にハッシュが付くので永続キャッシュしてよい |
| `/assets/*`（実在しない） | `no-store`・404 | 旧ハッシュに index.html を返すと HTML が JS の URL に1年残る事故になる |
| `/sw.js`・`/workbox-*.js`・`/registerSW.js`・`/manifest.webmanifest` | `no-cache` | 新しい版がすぐ端末に届くように |
| それ以外（画面の URL は index.html にフォールバック） | `no-cache` | デプロイ即反映 |

CSP は外部通信をしない前提で `default-src 'self'` に閉じている（外部フォント・解析タグは使わない）。

## 2. 公開 URL

**決定：`https://kj17-spi.kajims.com/`（サブドメイン直下）**。KJ06-KSD（`kj06-ksd.kajims.com`）と同じ形。

- ビルドは既定のまま（`BASE_PATH=/`）。マニフェストの `start_url`・`scope`、Service Worker の範囲はすべて `/`
- エッジ Caddy に足す設定（TLS 証明書はエッジ Caddy が自動で取る。同じ内容を `deploy/edge-site.caddy` に置いてある）：

```
kj17-spi.kajims.com {
	encode zstd gzip
	reverse_proxy kj17-spi-web:80
}
```

- DNS：`kj17-spi.kajims.com` の A（／AAAA）レコードを VPS に向ける（`kj06-ksd.kajims.com` と同じ向き先）
- 学習記録（localStorage）と保存データはオリジン `https://kj17-spi.kajims.com` に結びつく。あとから URL を変えると端末側の保存は引き継がれないので、この URL で固定する

将来サブパスへ移す場合に備えて、`BASE_PATH` によるサブパス配信も動く状態を保っている（E2E でも確認し続ける）。

| 形 | ビルド | エッジ Caddy の設定例 |
| --- | --- | --- |
| サブドメイン（**採用**：`kj17-spi.kajims.com`） | そのまま（`BASE_PATH=/`） | 上の設定 |
| サブパス（参考：`kajims.com/spi/`） | `BASE_PATH=/spi/`（Docker なら `--build-arg BASE_PATH=/spi/`） | `handle_path /spi/* { reverse_proxy kj17-spi-web:80 }` と `redir /spi /spi/ 308` |

- サブパスのときは、エッジでプレフィックスを外してからコンテナへ渡す（コンテナ側は常に `/` 直下で配信する）
- `BASE_PATH` を変えると、アセット・マニフェスト（`start_url`・`scope`）・Service Worker の範囲・画面のルーティングがすべてそのパスに合わせて出力される
- 公開 URL を途中で変えると、端末に入った PWA と学習記録（localStorage はオリジン単位）は引き継がれない。変える場合は学習記録の「書き出す／読み込む」で移してもらう

## 3. ローカルでの確認手順

```bash
npm ci
npm run validate && npm run verify   # 問題データの検査・検算
npm run build

# (a) いちばん手軽: Vite のプレビュー
npx vite preview                      # http://localhost:4173

# (b) 本番と同じ Caddy の規則で配信（caddy コマンドが必要）
npm run serve:caddy                   # http://localhost:8080

# (b') kajims.com と同じ形（ルート直下とサブパス /spi/ の両方）で E2E テスト（caddy コマンドが必要）
npm run test:e2e:caddy

# (c) 本番と同じコンテナで確認（Docker が必要）
docker compose up --build             # http://localhost:8080
BASE_PATH=/spi/ docker compose --profile subpath up --build   # http://localhost:8081/spi/（エッジ役つき）
```

オフライン動作の確認：一度ページを開いて Service Worker が有効になったあと、ブラウザの開発者ツールで「オフライン」にして再読み込みし、各分野の問題が開けることを確かめる（E2E テストでも自動で確認する）。

## 4. 機内モード（Wi-Fi・電波なし）で使うための設計

飛行機の中など、通信がまったく無い場所で全機能が動くことを必須要件にしている。

| 仕組み | 内容 |
| --- | --- |
| 全ファイルのプリキャッシュ | 画面・問題データ（全28カテゴリ・2,016問）・アイコン・マニフェストの計44ファイル（約3.8MB）を、初回アクセス時に Service Worker が端末へ保存する。実行時に取りに行くファイルは無い |
| 外部リソースを使わない | フォントは端末の日本語フォント、解析タグ・CDN は使わない（CSP も `'self'` に閉じている） |
| 画面の URL を直接開いても動く | Service Worker の `navigateFallback` で、オフラインでも `/history` などを直接開ける |
| 学習記録は端末内 | localStorage に保存。書き出し（JSON）・読み込みもオフラインで動く |
| 準備完了の表示 | ヘッダー右上に「機内モードOK」（保存済み）／「オフライン準備中…」／「オフライン中」を出す。乗る前に確かめられる |
| 保存の失敗からの回復 | 初回の保存が途中で切れる（空港の Wi-Fi など）とブラウザは Service Worker の登録ごと消すので、通信が戻ったら開いたまま登録し直す（15秒ごと・online・画面表示時） |
| 保存漏れの検査 | `npm run build` の最後に `scripts/check-precache.ts` が、配信ファイルがすべてプリキャッシュに入っているかを確かめる（Workbox はサイズ超過のファイルを黙って外すため） |
| 保存データの消去対策 | 準備完了時に `navigator.storage.persist()` で永続保存を申請し、空き容量不足でブラウザに消されにくくする |
| 更新の扱い | 通信できるときだけ更新を確かめる。解答中は更新の適用（再読み込み）を待つ |

**保存先は「端末」ではなく「開いたブラウザ／ホーム画面のアプリ」ごと**。Safari と Chrome、Safari とホーム画面に追加したアプリ（iPhone）、LINE などのアプリ内ブラウザは、それぞれ別に保存する。準備したのと同じ方法で機内でも開く必要があるので、画面の案内でも常にそう伝える。

利用者向けの手順（ホーム画面にも、開いている環境に合わせて表示する）：
1. iPhone・iPad は、先に「共有」→「ホーム画面に追加」をして、そのアイコンから開く（Safari のタブのままだと、しばらく開かないと保存データが消えることがある）
2. 通信できる場所でページを開いたまま待ち、右上が「機内モードOK」になれば準備完了
3. 機内でも同じ方法（同じブラウザ・同じホーム画面のアイコン）で開く。乗る前にもう一度開いて「機内モードOK」を確かめると安心
4. LINE などのアプリ内ブラウザで開いたときは、Safari や Chrome で開き直してから準備する（共有する URL に `?openExternalBrowser=1` を付けると LINE は外部ブラウザで開く）
5. 学習記録を別のブラウザ・ホーム画面のアプリに移すときは「学習記録」→「書き出す／読み込む」

E2E テスト（`e2e/offline.spec.ts`）で次を確かめている：
- オフラインにする前にブラウザの HTTP キャッシュを消し、以後の読み込みがすべて Service Worker から返る（プリキャッシュ漏れを見逃さない）
- オフラインで再読み込みしても全分野の問題が読める／アプリを閉じてから電波なしで開き直し、各画面の URL を直接開いても使える
- ロゴでホームに戻ってから電波なしで読み込み直しても開ける（サブパス配信でも Service Worker の範囲内）
- 初回の保存が途中で失敗しても、通信が戻れば開いたまま保存し直して「機内モードOK」になる

## 5. 本番に出すとき（未実施）

1. DNS に `kj17-spi.kajims.com` を追加する（VPS に向ける）
2. VPS でこのリポジトリを取得し、`docker compose -f compose.yml -f compose.prod.yml up -d --build`（`BASE_PATH` は指定しない＝ `/`）
3. エッジ Caddy に「2. 公開 URL」の `kj17-spi.kajims.com { ... }` を足して再読み込み
4. 確認：
   - `curl -I https://kj17-spi.kajims.com/sw.js` で `Cache-Control: no-cache` と CSP が付いている
   - `curl -I https://kj17-spi.kajims.com/assets/存在しない.js` が 404（index.html を返さない）
   - 本番 URL に対して E2E を流す：`E2E_BASE_URL=https://kj17-spi.kajims.com/ npm run test:e2e`（機内モードのテストを含む）

`vercel.json` は Vercel に置く場合の SPA リライト設定として残してある（kajims.com で自前配信するなら使わない）。

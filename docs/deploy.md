# 配信設計（kajims.com）

最終的な公開先は **kajims.com**。いまは**ローカルで設計・検証する段階**で、本番へのデプロイはまだしていない。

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

## 2. 公開 URL の形

まだ決めていないので、どちらにも対応できるようにしてある。

| 形 | ビルド | エッジ Caddy の設定例 |
| --- | --- | --- |
| サブドメイン（例: `kj17-spi.kajims.com`） | そのまま（`BASE_PATH=/`） | `kj17-spi.kajims.com { reverse_proxy kj17-spi-web:80 }` |
| サブパス（例: `kajims.com/spi/`） | `BASE_PATH=/spi/`（Docker なら `--build-arg BASE_PATH=/spi/`） | `handle_path /spi/* { reverse_proxy kj17-spi-web:80 }` と `redir /spi /spi/ 308` |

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
| 全ファイルのプリキャッシュ | 画面・問題データ（全28カテゴリ・672問）・アイコン・マニフェストの計44ファイル（約1.3MB）を、初回アクセス時に Service Worker が端末へ保存する。実行時に取りに行くファイルは無い |
| 外部リソースを使わない | フォントは端末の日本語フォント、解析タグ・CDN は使わない（CSP も `'self'` に閉じている） |
| 画面の URL を直接開いても動く | Service Worker の `navigateFallback` で、オフラインでも `/history` などを直接開ける |
| 学習記録は端末内 | localStorage に保存。書き出し（JSON）・読み込みもオフラインで動く |
| 準備完了の表示 | ヘッダー右上に「機内モードOK」（保存済み）／「オフライン準備中…」／「オフライン中」を出す。乗る前に確かめられる |
| 保存データの消去対策 | 準備完了時に `navigator.storage.persist()` で永続保存を申請し、空き容量不足でブラウザに消されにくくする |
| 更新の扱い | 通信できるときだけ更新を確かめる。解答中は更新の適用（再読み込み）を待つ |

利用者向けの手順（ホーム画面にも表示する）：
1. 通信できる場所で一度ページを開き、右上が「機内モードOK」になるまで待つ
2. スマホは「ホーム画面に追加」しておく（iPhone の Safari は、ホーム画面に追加していないサイトの保存データを、しばらく使わないと消すことがある）
3. あとは機内モードのまま開いて使える

E2E テスト（`e2e/offline.spec.ts`）で、オフラインで再読み込みしても全分野の問題が読めること、アプリを閉じてから電波なしで開き直し、各画面の URL を直接開いても使えることを確かめている。

## 5. 本番に出すとき（未実施）

1. 公開 URL の形（サブドメインかサブパスか）を決める
2. VPS で `docker compose -f compose.yml -f compose.prod.yml up -d --build`（サブパスなら `BASE_PATH` を build arg で渡す）
3. エッジ Caddy に上の表の設定を足して再読み込み
4. `curl -I https://<公開URL>/sw.js` で `Cache-Control: no-cache` と CSP が付いていることを確認する

`vercel.json` は Vercel に置く場合の SPA リライト設定として残してある（kajims.com で自前配信するなら使わない）。

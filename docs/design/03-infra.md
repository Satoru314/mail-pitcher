# 3. インフラ構成

[← 目次](README.md)

## 3.1 必要なアカウント・リソース

| リソース | 用途 | 費用 |
|---|---|---|
| 独自ドメイン(例: `beef2line.com`) | 受信アドレス+OTP送信元。以下 `<DOMAIN>` と表記 | 年1,500円前後 |
| Cloudflareアカウント | ドメインのDNS管理、Email Routing、Worker、KV | 無料枠 |
| LINE公式アカウント+Messaging APIチャネル | 「Beef通知くん」。push送信 | 無料枠(月200通) |
| LINE Loginチャネル(同一プロバイダー内) | LIFFのホスト | 無料 |
| Resendアカウント | OTP送信 | 無料枠 |

**重要: Messaging APIチャネルとLINE Loginチャネルは必ず同一プロバイダー配下に作ること。** プロバイダーが異なると、LIFFで取得できるuserIdとMessaging APIでpushに使うuserIdが別物になり、紐付けが成立しない。

## 3.2 DNS設定(Cloudflareダッシュボード)

| レコード | 内容 | 目的 |
|---|---|---|
| MX | Email Routing有効化時に自動設定(`route1〜3.mx.cloudflare.net`) | 受信 |
| TXT (SPF) | Email Routing用+Resend用を統合した1レコード | 送信ドメイン認証 |
| TXT (DKIM) | Resendが指定する `resend._domainkey` 等 | 送信ドメイン認証 |
| TXT (DMARC) | `v=DMARC1; p=none; rua=mailto:admin@<DOMAIN>` から開始 | 送信ドメイン認証 |

注意: SPFのTXTレコードはドメインに1つしか置けない。Email RoutingとResendの両方を使う場合、`v=spf1 include:_spf.mx.cloudflare.net include:amazonses.com ~all` のように **1レコードに統合**する(includeの値は各ダッシュボードの指示に従う)。別々に2レコード作るとSPF自体が無効になるので注意。

## 3.3 Email Routing設定

- カスタムアドレス: `inbox@<DOMAIN>` → アクション「Send to a Worker」→ 本Worker
- catch-allは**無効**(必要な受け口は1個で十分。露出面を増やさない)
- ユーザーに案内する転送先はこの `inbox@<DOMAIN>` 1本(全ユーザー共通)

## 3.4 Worker構成

```
mail2line/
├── wrangler.toml          # 設定(KVバインディング、vars)
├── .dev.vars              # ローカル用シークレット(gitignore必須)
├── .dev.vars.example      # テンプレート(コミットする)
├── src/
│   ├── index.(js|ts)      # entry: email() / fetch() のルーティングのみ
│   ├── mail/
│   │   ├── receive.(js|ts)   # 受信フロー(§6)
│   │   └── parser.(js|ts)    # BEEF+パーサー(§6.4)
│   ├── register/
│   │   ├── api.(js|ts)       # /api/register/* (§8)
│   │   └── liff.html         # 登録フォーム(§7.4)
│   ├── lib/
│   │   ├── line.(js|ts)      # push / IDトークン検証
│   │   ├── otp.(js|ts)       # 生成・ハッシュ・照合
│   │   └── kv.(js|ts)        # キー設計の実装(§5)
│   └── pages/
│       └── setup.html        # 転送設定の手順ページ(§10.4)
└── test/
    └── fixtures/*.eml        # 採取した実EML(テストデータ)
```

## 3.5 環境変数・シークレット一覧

| 名前 | 種別 | 内容 |
|---|---|---|
| `LINE_CHANNEL_ACCESS_TOKEN` | secret | Messaging APIの長期チャネルアクセストークン |
| `LINE_LOGIN_CHANNEL_ID` | vars | LINE LoginチャネルのID(IDトークン検証のaudience) |
| `RESEND_API_KEY` | secret | Resend APIキー |
| `EMAIL_DOMAIN` | vars | `<DOMAIN>` |
| `ALLOWED_SENDER` | vars | `noreply@beefplus.center.kobe-u.ac.jp` |
| `ALLOWED_USER_DOMAIN` | vars | `stu.kobe-u.ac.jp` |
| `LIFF_ID` | vars | LIFFアプリのID(公開情報) |
| `OTP_PEPPER` | secret | OTPハッシュ用の秘密ソルト |
| `ADMIN_FORWARD` | vars | 処理不能メールの退避先アドレス(§9.2)。任意 |

運用ルール: secretはローカルでは `.dev.vars`、本番では `wrangler secret put <NAME>`。**コード・リポジトリ・チャットに値を書かない。** シークレットを外部に貼ってしまった場合は即時再発行する。

## 3.6 環境分離

| | ローカル | 本番 |
|---|---|---|
| 起動 | `wrangler dev` | `wrangler deploy` |
| メール着弾 | curlで疑似着弾(§12.1) | Email Routing経由 |
| KV | wranglerのローカルエミュレーション | 本物のKV namespace |
| シークレット | `.dev.vars` | `wrangler secret` |
| LIFFエンドポイント | `wrangler dev`+トンネル or 本番で確認 | `https://<worker>.workers.dev/liff` またはカスタムドメイン |

LIFFはLINEアプリ内から開かれるため完全ローカルでのUI確認が難しい。フォームのロジック検証はモック(`liff.getIDToken()` をスタブ)で行い、実機確認は本番URLで行う二段構えとする。

# Beef通知くん 設計書 目次

- 版: v0.1 (2026-07-13)
- ステータス: リダイレクト実EMLの検証待ち項目あり([14-open-questions.md](14-open-questions.md)に集約)
- 実装言語: JavaScript または TypeScript (Cloudflare Workers)

全体は `DESIGN.md`(単一ファイル版)と同内容を、読みやすい単位に分割したもの。

> **⚠ 実装方針の変更(2026-07-13、v0.1公開後)**
> 検討の結果、実行基盤を **Cloudflare Workers → Vercel(Next.js, TypeScript)** に変更した。
> あわせて以下も置き換えている。設計思想(§2.2の原則、§6のフロー、§9のエラーハンドリング方針など)は
> 変わらず有効なので、以下の対応表で読み替えること。以下は書きなぐりの対応メモであり、
> 各章本文は未反映(v0.1のまま)。
>
> | 設計書(v0.1)の記述 | 実際の実装 |
> |---|---|
> | Cloudflare Email Routing + Worker `email()`(§2, §3.3, §6) | **Postmark Inbound**(独自ドメインのMXをPostmarkに向け、パース済みJSONを`/api/mail`にWebhook POST。MIMEデコードはPostmark側で完結するので`postal-mime`相当のライブラリは不要になった) |
> | Cloudflare Worker `fetch()`(§3.4, §8) | **Next.js App Router の Route Handlers**(`src/app/api/**/route.ts`)。ルーティングは全部Next.js標準機能で賄うため、検討していたHonoは不採用 |
> | Workers KV(§5) | **Upstash Redis**(`@upstash/redis`)。キー設計・TTL・整合性ルールはほぼそのまま踏襲 |
> | Resend(OTPメール送信、§8.1) | **Postmark送信API**(受信も送信もPostmark 1本に統合) |
> | `message.forward()` によるフォールバック退避(§9.3, §9.4) | Postmark送信APIで管理者アドレスへメール送信する方式に置き換え(`src/lib/postmark.ts`の`sendAdminAlert`) |
> | `.dev.vars` / `wrangler secret`(§3.5, §3.6) | Next.js標準の `.env.local`(開発) / Vercelダッシュボードの環境変数(本番) |
>
> 実装は `src/` 配下にあり、加えて元設計にない**開発用デバッグ画面**(`/debug/*`)を追加している
> (本番では404になるようガード済み)。詳細はリポジトリのコードとコミット履歴を正とする。

1. [概要・スコープ・受容リスク](01-overview.md)
2. [全体アーキテクチャ](02-architecture.md)
3. [インフラ構成](03-infra.md)
4. [識別子の整理](04-identifiers.md)
5. [データ設計(Workers KV)](05-data-kv.md)
6. [メール受信処理(email ハンドラ)](06-mail-processing.md)
7. [ユーザー登録 — LIFF詳解](07-liff.md)
8. [API仕様(fetch ハンドラ)](08-api.md)
9. [エラーハンドリング方針](09-error-handling.md)
10. [ユーザー体験設計](10-ux.md)
11. [セキュリティ設計](11-security.md)
12. [開発・テスト計画](12-dev-test-plan.md)
13. [宿題箱(Post-MVP)](13-backlog.md)
14. [未確定事項(実EML検証待ち)](14-open-questions.md)

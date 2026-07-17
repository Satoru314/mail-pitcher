# 8. API仕様(fetch ハンドラ)

[← 目次](README.md)

すべて同一Worker。ルーティング:

| Method | Path | 用途 |
|---|---|---|
| GET | `/liff` | 登録フォームHTML |
| GET | `/setup` | 転送設定手順ページHTML |
| POST | `/api/register/start` | OTP発行 |
| POST | `/api/register/verify` | OTP照合・本登録 |

## 8.1 POST /api/register/start

Request:
```json
{ "idToken": "eyJ...", "email": "2474393t@stu.kobe-u.ac.jp" }
```

処理:
1. IDトークン検証([7.3](07-liff.md#73-useridの受け渡しとidトークン検証セキュリティの要)) → userId。失敗 → 401 `TOKEN_INVALID` / `TOKEN_EXPIRED`
2. メアド正規化(trim+小文字化)。形式・ドメイン検証(`@stu.kobe-u.ac.jp` 以外) → 400 `INVALID_EMAIL_DOMAIN`
3. レート制限: 既存 `pending:{userId}` の `issuedAt` が60秒以内 → 429 `RESEND_TOO_SOON`(連打・メール爆撃防止)
4. OTP生成: 6桁、`crypto.getRandomValues` 使用(`Math.random`禁止)
5. `otpHash = SHA-256(otp + OTP_PEPPER)` を計算し、`pending:{userId}` をTTL600秒で書き込み(再送時は上書き=旧OTP無効化)
6. Resendで送信。送信元 `Beef通知くん <verify@<DOMAIN>>`、件名「【Beef通知くん】確認コード: {otp}」(件名にも入れる: 通知プレビューだけで完結し、Gmail転送でも視認しやすい)
7. Resend失敗 → pendingを削除して 502 `MAIL_SEND_FAILED`

Response: `200 { "ok": true }` / エラー時 `{ "ok": false, "code": "...", "message": "ユーザー向け文言" }`

## 8.2 POST /api/register/verify

Request:
```json
{ "idToken": "eyJ...", "otp": "482913" }
```

処理:
1. IDトークン検証 → userId
2. `pending:{userId}` 取得。無い(期限切れ含む) → 410 `OTP_EXPIRED`
3. `attempts >= 5` → pendingを削除して 429 `TOO_MANY_ATTEMPTS`
4. ハッシュ照合。不一致 → `attempts+1` で書き戻し、401 `OTP_MISMATCH`(残り回数をレスポンスに含める)
5. 一致 → [5.1](05-data-kv.md#51-整合性ルール)の整合性ルールに従い `email:` / `user:` を書き込み、`pending:` 削除
6. LINEへ完了push: 「✅ 連携完了!最後の設定はこちら → https://<worker>/setup」(push失敗しても登録自体は成功として200を返す。導線はS3画面が担保)

## 8.3 API共通仕様

- CORSは同一オリジン(LIFFもWorker配信)のため不要。他オリジンからのアクセスは拒否
- Content-Type: application/json 以外は 415
- 不正JSONは 400
- エラーレスポンスの `message` はそのまま画面に出せる日本語文言とする(コード側で文言を持たない)

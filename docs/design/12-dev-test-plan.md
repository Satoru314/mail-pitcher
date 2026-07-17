# 12. 開発・テスト計画

[← 目次](README.md)

## 12.1 ローカル開発

- `wrangler dev` でWorker起動。emailハンドラへの疑似着弾は、ローカルエンドポイント(`/cdn-cgi/handler/email`)へ実EMLをPOSTする方式(コマンド形式はwranglerのバージョン差異があるため公式ドキュメント「Email Workers - Local Development」を正とする)
- テストフィクスチャ: 採取済みの実EML(`更新通知_履修者_.eml`)+今後採取する各パターンを `test/fixtures/` に蓄積
- パーサーは純関数として切り出し、フィクスチャ入力→期待出力のユニットテストを整備(パターン追補時のリグレッション防止)

## 12.2 結合テスト(本番リソース使用)

1. デプロイ → Email Routingのカスタムアドレスに手元から実メール送信 → LINE着信まで通し確認
2. LIFF実機確認: 友だち追加→登録→OTP→完了push→setupページ
3. **OTP到達性テスト**: `verify@<DOMAIN>` から自分の `stu.kobe-u.ac.jp` 宛に送り、(a) M365受信箱で迷惑判定されないか (b) Gmail転送後も迷惑判定されないか。SPF/DKIM/DMARC設定後に実施
4. リダイレクト通し: Outlookルール設定済み状態でBEEF+の実通知を待ち、LINE着信を確認

## 12.3 実装順序

```
Phase 1  パーサー(ユニットテスト付き) → email() → ローカル疑似着弾で通し
Phase 2  /api/register/* → LIFFフォーム → OTP(Resend)
Phase 3  ドメイン/DNS/Email Routing/LIFF公開 → デプロイ → §12.2
Phase 4  知人βユーザー投入 → 効果検証2週間
```

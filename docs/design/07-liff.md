# 7. ユーザー登録 — LIFF詳解

[← 目次](README.md)

## 7.1 LIFFとは何か(前提知識)

LIFF (LINE Front-end Framework) は、**LINEアプリ内のブラウザで開く、こちらが用意した普通のWebページ**である。特別なのは次の1点だけ:

> ページ内で LIFF SDK(LINEが配布するJS)を初期化すると、**「今このページを開いているLINEユーザーが誰か」をページのJSが取得できる。**

ユーザーがLINEにログイン済みの状態でページが開くため、ID・パスワード入力なしで本人性が得られる。これにより:

- webhookも会話状態管理も不要になる(登録に必要な「userIdの特定」がページ側で済むため)
- 入力UIが普通のHTMLフォームになる(チャット入力より誤入力が少なく、バリデーションが効く)

## 7.2 構成要素の関係

```
LINEプロバイダー(あなたのアカウント)
├── Messaging APIチャネル「Beef通知くん」
│     └ push送信・あいさつメッセージ担当
└── LINE Loginチャネル「Beef通知くん 登録」
      └ LIFFアプリを1個登録
          ├ LIFF ID: 1234567890-abcdefgh(公開情報)
          ├ LIFF URL: https://liff.line.me/{LIFF_ID}  ←ユーザーに配るリンク
          └ エンドポイントURL: https://<worker>/liff  ←実体のHTMLの場所
```

ユーザーが LIFF URL をタップ → LINEがアプリ内ブラウザでエンドポイントURLを開く → ページがLIFF SDKを初期化、という流れ。**同一プロバイダー配下であれば、LIFFで取れるuserIdとMessaging APIのpush宛先userIdは同一**([3.1](03-infra.md#31-必要なアカウントリソース)の注意はこのため)。

## 7.3 userIdの受け渡しとIDトークン検証(セキュリティの要)

LIFFのJSからは `liff.getProfile()` でuserIdが直接取れるが、**これをそのままAPIに送らせてはいけない**。ブラウザから送られる値は何でも詐称できるため、悪意あるクライアントが他人のuserIdを申告して登録を汚染できてしまう。

正しい方式:

```
LIFF側:   idToken = liff.getIDToken()   // LINEが署名したJWT
          ↓ これをAPIリクエストに添付
Worker側: POST https://api.line.me/oauth2/v2.1/verify
            form: id_token={idToken}, client_id={LINE_LOGIN_CHANNEL_ID}
          → 検証OKならレスポンスの sub フィールドが本物のuserId
```

**Workerは、クライアントが申告するuserIdを一切信用せず、常にIDトークン検証の結果(sub)だけを使う。** IDトークンには有効期限があるため、期限切れエラー時はLIFF側で `liff.login()` により再取得させる([9.6](09-error-handling.md#96-liff登録側のエラー画面文言込み))。

## 7.4 登録フォームのUX(画面状態遷移)

1ページのSPA的フォーム。状態は5つ:

```
[S0 初期化中]
  liff.init({liffId}) 実行中。スピナー表示。
  ├ 成功 → S1
  ├ LINE外ブラウザで開かれた(liff.isInClient()=false かつ未ログイン)
  │    → 「LINEアプリ内から開いてください」+LIFF URLの再掲 (E1)
  └ init失敗 → 「読み込みに失敗しました。開き直してください」(E2)

[S1 メアド入力]
  入力欄1つ+送信ボタン。
  プレースホルダ: 「例: 2474393t@stu.kobe-u.ac.jp」
  クライアント側バリデーション: @以降が stu.kobe-u.ac.jp か
  補助文言: 「学籍番号のメールアドレスに確認コードを送ります。
            Gmailに転送設定済みの人はGmailに届きます」
  送信 → POST /api/register/start → 成功でS2

[S2 OTP入力]
  6桁数字入力欄(inputmode="numeric")+検証ボタン+「コードを再送」リンク。
  文言: 「{メアド} に6桁のコードを送りました(有効期限10分)。
        届かない場合は迷惑メールフォルダも確認してください」
  検証 → POST /api/register/verify
  ├ 成功 → S3
  ├ 不一致 → 残り試行回数を表示して再入力
  └ 期限切れ/試行超過 → S1へ戻す(E3)

[S3 登録完了]
  「✅ 連携完了!最後にOutlookで転送設定をしてください」
  → 手順ページ(§10.4)への大きなボタン
  → 同時にWorkerがLINEへpush(§8.2)するため、閉じても導線が残る

[E* エラー各種] §9.6参照
```

## 7.5 LIFF設定値

| 項目 | 値 |
|---|---|
| サイズ | Tall(フォーム1枚に全画面は不要) |
| Scope | `profile` `openid`(IDトークン取得にopenidが必要) |
| エンドポイントURL | `https://<worker>/liff` |
| チャネル公開状態 | 「公開」にする(開発中のままだと開発者以外がLIFFを開けない) |

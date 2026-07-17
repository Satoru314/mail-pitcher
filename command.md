### トークン取得
```
curl -X POST https://api.line.me/oauth2/v3/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=詳細はenvファイル" \
  -d "client_secret=詳細はenvファイル"
```


###　全体メッセージ
```
curl -X POST https://api.line.me/v2/bot/message/broadcast \
  -H "Authorization: Bearer ここに①のトークン" \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"type":"text","text":"Beef通知くんテスト送信🐼"}]}'
``` 

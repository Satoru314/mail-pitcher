// 転送設定手順ページ(docs/design/10-ux.md §10.4)
import { Card, PageHeader } from '@/components/ui';

export default function SetupPage() {
  const allowedSender = process.env.ALLOWED_SENDER ?? 'noreply@beefplus.center.kobe-u.ac.jp';
  const inboxAddress = `inbox@${process.env.EMAIL_DOMAIN ?? '<DOMAIN>'}`;

  return (
    <main className="mx-auto max-w-xl p-6">
      <PageHeader title="転送設定(最後のステップ)" />

      <Card className="space-y-4">
        <p className="text-sm text-slate-700">
          この設定でBEEF+のメールだけが転送されます。他のメールは一切転送されません。
        </p>

        <ol className="list-decimal space-y-3 pl-5 text-sm text-slate-700">
          <li>
            <a
              className="text-emerald-700 underline"
              href="https://outlook.office.com/mail/"
              target="_blank"
              rel="noreferrer"
            >
              Outlook on the web
            </a>{' '}
            にサインインする
          </li>
          <li>設定(歯車アイコン) → メール → ルール → 「新しいルールを追加」</li>
          <li>
            名前: <code className="rounded bg-slate-100 px-1">Beef通知くん</code>
          </li>
          <li>
            条件: 差出人 =
            <pre className="mt-1 rounded bg-slate-100 p-2 text-xs">{allowedSender}</pre>
          </li>
          <li>
            アクション: <strong>リダイレクト</strong> →
            <pre className="mt-1 rounded bg-slate-100 p-2 text-xs">{inboxAddress}</pre>
            (「転送」ではなく必ず「リダイレクト」を選んでください)
          </li>
          <li>保存する</li>
        </ol>

        <p className="text-sm text-slate-700">
          次にBEEF+の更新があるとLINEに届きます。テストしたい場合は、履修中の科目で資料が更新されるのを待つのが確実です。
        </p>
      </Card>

      <Card className="mt-4">
        <h2 className="mb-2 font-semibold text-slate-800">届かないときは</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>ルールの差出人アドレスの綴りが正しいか</li>
          <li>「リダイレクト」ではなく「転送」になっていないか</li>
          <li>登録したメールアドレスとBEEF+通知の宛先が一致しているか</li>
        </ul>
      </Card>
    </main>
  );
}

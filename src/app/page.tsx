import Link from 'next/link';
import { Card, PageHeader } from '@/components/ui';

// デバッグ用トップページ(ユーザー導線はLINEのあいさつメッセージから /liff へ直接飛ぶ想定)
export default function DebugHomePage() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <PageHeader title="Beef通知くん" description="BEEF+の更新通知をLINEに届けるサービス" />
      <Card>
        <ul className="space-y-2 text-sm">
          <li>
            <Link className="text-emerald-700 underline" href="/liff">
              /liff
            </Link>{' '}
            — 登録フォーム(LINEアプリ内でのみ本来動作する)
          </li>
          <li>
            <Link className="text-emerald-700 underline" href="/setup">
              /setup
            </Link>{' '}
            — 転送設定手順
          </li>
          <li>
            <Link className="text-emerald-700 underline" href="/debug">
              /debug
            </Link>{' '}
            — 開発用デバッグメニュー(本番では404)
          </li>
        </ul>
      </Card>
    </main>
  );
}

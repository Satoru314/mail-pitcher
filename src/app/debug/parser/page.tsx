import { guardDebugPage } from '@/lib/debugGuard';
import { PageHeader } from '@/components/ui';
import { ParserClient } from './ParserClient';

export default function ParserDebugPage() {
  guardDebugPage();

  return (
    <main className="mx-auto max-w-5xl p-8">
      <PageHeader title="パーサー動作確認" description="BEEF+の本文(TextBody相当)を貼り付けてパース結果を見る" />
      <ParserClient />
    </main>
  );
}

import { guardDebugPage } from '@/lib/debugGuard';
import { PageHeader } from '@/components/ui';
import { OutboxClient } from './OutboxClient';

export default function OutboxDebugPage() {
  guardDebugPage();

  return (
    <main className="mx-auto max-w-4xl p-8">
      <PageHeader
        title="送信outbox / KVダンプ"
        description="モックのLINE push・メール送信ログと、インメモリKVの中身を見る(サーバー再起動でリセットされる)"
      />
      <OutboxClient />
    </main>
  );
}

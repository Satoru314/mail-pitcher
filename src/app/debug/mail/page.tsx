import { guardDebugPage } from '@/lib/debugGuard';
import { PageHeader } from '@/components/ui';
import { MailSimulatorClient } from './MailSimulatorClient';

export default function MailDebugPage() {
  guardDebugPage();

  return (
    <main className="mx-auto max-w-3xl p-8">
      <PageHeader
        title="受信メール シミュレーター"
        description="Postmark Inbound Webhookのペイロードを模して /api/mail と同じ処理(handleInboundEmail)を直接叩く"
      />
      <MailSimulatorClient />
    </main>
  );
}

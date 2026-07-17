import { guardDebugPage } from '@/lib/debugGuard';
import { PageHeader } from '@/components/ui';
import { RegisterDebugClient } from './RegisterDebugClient';

export default function RegisterDebugPage() {
  guardDebugPage();

  return (
    <main className="mx-auto max-w-2xl p-8">
      <PageHeader
        title="登録フロー確認"
        description="実LINEアプリ・実LIFFを使わず、/api/register/start と /api/register/verify を直接叩いて確認する"
      />
      <RegisterDebugClient />
    </main>
  );
}

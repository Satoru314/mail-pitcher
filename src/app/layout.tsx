import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Beef通知くん',
  description: 'BEEF+の更新通知をLINEに届けるサービス',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}

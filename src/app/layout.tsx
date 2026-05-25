import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from './providers';

export const metadata: Metadata = {
  title: 'Lemon Prompt - 柠檬提示词花园',
  description: '快速、优雅的提示词复制管理中心',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

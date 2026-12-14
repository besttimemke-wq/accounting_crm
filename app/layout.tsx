import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { WorkspaceProvider } from '@/components/WorkspaceContext';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Unsaid Workspace — Business Overview',
  description: 'Unified business finance, operations, and CRM workspace.',
  openGraph: {
    title: 'Unsaid Workspace — Business Overview',
    description: 'Unified business finance, operations, and CRM workspace.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Unsaid Workspace — Business Overview',
    description: 'Unified business finance, operations, and CRM workspace.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body
        className="min-h-screen bg-white text-neutral-900 antialiased selection:bg-neutral-900 selection:text-white"
        suppressHydrationWarning
      >
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}

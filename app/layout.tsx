import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'MediMesh – Medicine Supply Intelligence Network',
  description:
    'Predictive stockout clock, FEFO expiry intelligence, and smart redistribution mesh for Patna District healthcare facilities (simulated demo).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased min-h-screen bg-background text-foreground selection:bg-teal-500/20">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

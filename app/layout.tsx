import { GlobalMotionProvider } from '@/components/GlobalMotionProvider';
import type { Metadata } from 'next';
import { Oswald } from 'next/font/google';
import './global.css';

const oswald = Oswald({
  subsets: ['latin'],
  weight: ['300'],
  variable: '--font-oswald',
});

export const metadata: Metadata = {
  title: 'Lhak-Sam Tax Exemption Certificates',
  description: 'Standing Instruction Donor Tax Exemption Portal',
  icons: {
    icon: '/images/lhaksam-logo.png',
    shortcut: '/images/lhaksam-logo.png',
    apple: '/images/lhaksam-logo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={oswald.variable}>
      <body className="bg-gray-50 text-gray-900 antialiased">
        <GlobalMotionProvider>{children}</GlobalMotionProvider>
      </body>
    </html>
  );
}

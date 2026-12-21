import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Shiva Science',
  description: 'Shiva Science — Shiva and the sixteen Chandra Kalas.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

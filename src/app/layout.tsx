import type { Metadata } from 'next';
import './globals.css';
import '@/styles/design-system.css';

export const metadata: Metadata = {
  title: 'Shiva Science — Transform Your Life From Within | P.P. Bhaiyaji',
  description:
    'Experience classical Vedic meditation, Chakra purification, Tattva Shuddhi, and bio-photonic Aura Scanning under the direct guidance of P.P. Bhaiyaji at our Goa ashram.',
  icons: {
    icon: '/resources/logo.png',
    apple: '/resources/logo.png',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body>{children}</body></html>;
}

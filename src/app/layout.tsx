import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://german-driving-exam-simulator.vercel.app'),
  title: 'Fahrstadt | Free German Driving Exam Simulator',
  description:
    'Practise the German practical driving test (Fahrprüfung) free in your browser — full mock exam, 10+ single tasks, real fault feedback. No download, no account.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'Fahrstadt',
    title: 'Fahrstadt | Free German Driving Exam Simulator',
    description:
      'Failed the test or about to take it? Practise the full German mock exam free in your browser — traffic lights, right-before-left, railway crossing, Autobahn and more.',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Fahrstadt — German driving exam simulator',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fahrstadt | Free German Driving Exam Simulator',
    description:
      'Practise the German practical driving test free in your browser — full mock exam with real fault feedback. No download, no account.',
    images: ['/og-image.jpg'],
  },
};

export const viewport: Viewport = { viewportFit: 'cover' };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html style={{ background: '#071422' }} lang="en" suppressHydrationWarning>
      <body>
        {children}
        <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}

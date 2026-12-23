import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { StatusTint } from './status-tint';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Golf Majors Pool',
  description: 'Season-long majors golf pool',
  manifest: '/manifest.webmanifest',
  // Link previews (iMessage, the share sheet) show the name and the GMP icon.
  metadataBase: new URL('https://golfmajorspool.com'),
  openGraph: {
    title: 'Golf Majors Pool',
    siteName: 'Golf Majors Pool',
    description: 'Season-long majors golf pool',
    images: [{ url: '/apple-touch-icon.png', width: 512, height: 512 }],
  },
  // Smart App Banner: iPhone Safari shows "Golf Majors Pool — Open / View" at the top of the website,
  // linking to the App Store (or opening the app if it's installed). Safari only; the app ignores it.
  itunes: { appId: '6831323254' },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Golf Majors Pool',
  },
  icons: {
    icon: [
      { url: '/golf-circle-icon.png', type: 'image/png' },
    ],
    shortcut: '/golf-circle-icon.png',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Tapping a text box never zooms the page. The app is drawn slightly scaled down on phones
  // (globals.css), which makes iPhone Safari zoom into inputs and push the right side off screen;
  // maximum-scale stops that auto-zoom. On the website people can still pinch-zoom (iOS ignores the
  // limit for pinching); the iPhone app build also turns pinch-zoom off and draws behind the notch
  // (globals.css pads .native-app back into the safe area).
  maximumScale: 1,
  ...(process.env.BUILD_TARGET === 'mobile'
    ? { viewportFit: 'cover' as const, userScalable: false }
    : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <head>
        {/* Before anything paints: mark signed-out website visits so the first-load screen is the front
            page's navy rather than the app's light loading screen (see .boot-screen in globals.css). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var n=window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform();var s=localStorage.getItem('golf-pool-live:session');var site=!(n||s||location.search);document.documentElement.setAttribute('data-boot',site?'site':'app');if(site){var st=document.createElement('style');st.id='boot-style';st.textContent='html,body{background:#0a2540!important}';document.head.appendChild(st)}}catch(e){}`,
          }}
        />
      </head>
      <body>
        <div className="app-root">{children}</div>
        <StatusTint />
      </body>
    </html>
  );
}

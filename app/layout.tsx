import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Bricolage_Grotesque } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import { ageYears, ageArticle } from '@/lib/age'
import { ACCENT_INIT_SCRIPT } from "@/lib/accent"
import { MOOD_INIT_SCRIPT } from "@/lib/mood"

const geist = Geist({ 
  subsets: ["latin"],
  variable: "--font-geist-sans"
});

// Display face for the new home page: a bold grotesque with a little character at large sizes.
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" })

const geistMono = Geist_Mono({ 
  subsets: ["latin"],
  variable: "--font-geist-mono"
});

export const metadata: Metadata = {
  // Google Search Console verification
  verification: {
    google: 'O3mzK2B28rXTv3XH1bqDHQntQ2bhQsdFJ_hR7xYjciE',
  },

  // Tab title — shows in Google search results
  title: {
    default: 'SUBIT | Web Developer & Web Designer',
    template: '%s | SUBIT',
  },

  // Meta description — shown under title in Google
  description: `SUBIT is ${ageArticle()} ${ageYears()}-year-old web developer and designer from Barishal, Bangladesh who designs and builds fast, clean websites.`,

  // Keywords (less important for Google now but still useful)
  keywords: [
    'SUBIT', 'subit', 'subynxz', 'web designer', 'web developer', 'frontend developer', 'Next.js developer',
    'Bangladesh developer', 'portfolio',
  ],

  // Author
  authors: [{ name: 'SUBIT', url: 'https://subit.site' }],
  creator: 'SUBIT',

  // Canonical URL — tells Google your main URL
  metadataBase: new URL('https://subit.site'),
  alternates: {
    canonical: '/',
  },

  // Robots — tell Google to index your site
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
    },
  },

   icons: {
    icon: [
      { url: '/favicon.ico?v=3' },
      { url: '/favicon-16x16.png?v=3', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png?v=3', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png?v=3',
  },

  // Open Graph — how your site looks when shared on Facebook, Discord, WhatsApp
  openGraph: {
    title: 'SUBIT | Web Developer & Web Designer',
    description: `Web development and web design. ${ageYears()}-year-old creator from Bangladesh.`,
    url: 'https://subit.site',
    siteName: 'SUBIT',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/og.jpg',
        width: 1200,
        height: 630,
        type: 'image/jpeg',
        alt: 'SUBIT - Web developer and designer.',
      },
    ],
  },

  // Twitter/X card — how your site looks when shared on Twitter
  twitter: {
    card: 'summary_large_image',
    title: 'SUBIT | Web Developer & Web Designer',
    description: `Web development and web design. ${ageYears()}-year-old creator from Bangladesh.`,
    creator: '@Fuegoweb3',
    images: ['/og.jpg'],
  },
}

export const viewport: Viewport = {
  themeColor: '#edeff2',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${bricolage.variable} bg-background`} suppressHydrationWarning>
      <head>
        <link rel="preload" as="image" href="/profile.jpg" fetchPriority="high" />
        <script dangerouslySetInnerHTML={{ __html: ACCENT_INIT_SCRIPT + MOOD_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        {children}
        <Analytics/>
      </body>
    </html>
  )
}
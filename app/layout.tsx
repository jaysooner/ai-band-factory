import type { Metadata } from 'next'
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

// globals.css maps Tailwind's font-sans and font-mono to these variables.
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: '--font-space-grotesk'
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: '--font-jetbrains-mono'
});

export const metadata: Metadata = {
  title: 'AI Band Factory | Generate Your Dream Band',
  description: 'Create fully AI-generated music bands with unique members, songs, album art, and lore. Generate, customize, and share your creations.',
  keywords: ['AI', 'music', 'band generator', 'AI music', 'creative studio'],
  openGraph: {
    title: 'AI Band Factory',
    description: 'Generate AI-powered music bands with unique characters, songs, and stories',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} bg-background`}>
      <body className="font-sans antialiased min-h-screen">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}

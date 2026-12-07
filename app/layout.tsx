import type { Metadata, Viewport } from 'next'
import { DM_Sans, Cormorant_Garamond } from 'next/font/google'
import './globals.css'
const sans = DM_Sans({ subsets: ['latin'], variable: '--font-dm' })
const serif = Cormorant_Garamond({ subsets: ['latin'], variable: '--font-cormorant' })
export const metadata: Metadata = { title: 'Martin Live', description: 'Un espacio privado para conversar con Martin.', manifest: '/manifest.webmanifest' }
export const viewport: Viewport = { themeColor: '#141b1c', colorScheme: 'dark' }
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es" className="bg-background"><body className={`${sans.variable} ${serif.variable} font-sans antialiased`}>{children}</body></html>
}

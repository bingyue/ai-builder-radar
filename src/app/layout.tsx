import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'

const geist = Geist({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'AIBuilderRadar - AI 创业机会导航站',
  description:
    '面向 AI Builder、独立开发者、AI 创业者的全球 AI 活动、黑客松、创业比赛与项目机会导航平台。',
  keywords: ['AI黑客松', 'AI创业', 'AI比赛', 'AI活动', '独立开发者', 'AI Builder'],
  openGraph: {
    title: 'AIBuilderRadar - AI 创业机会导航站',
    description: '追踪全球 AI 黑客松、创业大赛、开发者活动与投资机会',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className={`${geist.className} bg-white text-gray-900 antialiased`}>
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  )
}

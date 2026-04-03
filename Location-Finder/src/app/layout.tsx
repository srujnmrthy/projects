import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { PageLayout } from "@/components/layout/PageLayout"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Location Finder",
  description: "GPS tracking and data analysis",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <PageLayout>{children}</PageLayout>
      </body>
    </html>
  )
}
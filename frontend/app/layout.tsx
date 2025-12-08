import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'News Search',
  description: 'Search news articles with Solr',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}


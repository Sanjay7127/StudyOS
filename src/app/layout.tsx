import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "StudyOS - AI-Powered Learning Operating System",
    template: "%s | StudyOS",
  },
  description: "An AI-powered learning operating system. Transform any document into an interactive study experience with RAG chat, flashcards, and personalized learning paths.",
  keywords: ["education", "AI", "learning", "study", "flashcards", "RAG", "spaced repetition", "knowledge graph"],
  authors: [{ name: "Prakash Sanjay Palani", url: "https://github.com/Sanjay7127" }],
  creator: "Prakash Sanjay Palani",
  publisher: "Prakash Sanjay Palani",
  applicationName: "StudyOS",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://studyos.app"),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "StudyOS",
    title: "StudyOS - AI-Powered Learning Operating System",
    description: "An AI-powered learning operating system. Transform any document into an interactive study experience.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "StudyOS - AI-Powered Learning Operating System",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "StudyOS - AI-Powered Learning Operating System",
    description: "An AI-powered learning operating system. Transform any document into an interactive study experience.",
    images: ["/og-image.png"],
    creator: "@studyos_app",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.json",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen bg-background font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

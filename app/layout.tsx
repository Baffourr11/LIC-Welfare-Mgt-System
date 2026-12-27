import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/shared/pwa-register";
import { AppToaster } from "@/components/shared/app-toaster";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Faith Chapel Welfare | Member Care",
  description: "Welfare contributions and member support ledger.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/LIC-logo.svg", type: "image/svg+xml" }],
    shortcut: ["/LIC-logo.svg"],
    apple: [{ url: "/LIC-logo.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="faith-chapel-theme">
          {children}
          <AppToaster />
          <PwaRegister />
        </ThemeProvider>
      </body>
    </html>
  );
}

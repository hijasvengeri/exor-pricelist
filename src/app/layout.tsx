import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: "Exor Price List",
  description: "EXOR Medical Systems Customer Price List",

  openGraph: {
    title: "EXOR Price List",
    description: "EXOR Medical Systems Customer Price List",
    url: "https://exor-pricelist.vercel.app/",
    siteName: "EXOR Medical Systems",
    // Link preview image (WhatsApp, Telegram, etc.): the EXOR "O" mark
    images: [
      {
        url: "https://exor-pricelist.vercel.app/share-icon.png",
        width: 512,
        height: 512,
        alt: "EXOR Medical Systems",
      },
    ],
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "EXOR Price List",
    description: "EXOR Medical Systems Customer Price List",
    images: ["https://exor-pricelist.vercel.app/share-icon.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
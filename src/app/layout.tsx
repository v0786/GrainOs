import type { Metadata } from "next";
import { SessionProvider } from "@/components/auth/session-provider";
import "@/app/globals.css";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "GrainOS — Society Grain Procurement",
  description: "WhatsApp-first grain procurement for residential societies",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.variable}>{children}</body>
    </html>
  );
}

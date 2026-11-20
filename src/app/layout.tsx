import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { CloudSync } from "@/components/CloudSync";
import { PwaRegister } from "@/components/PwaRegister";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["500", "700", "800"] });

export const metadata: Metadata = {
  title: "Faseh — Fasih Inggris, bukan cuma hafal grammar",
  description: "Latihan speaking, shadowing, dan listening 10 menit sehari bareng Kak Beo. Dibuat untuk orang Indonesia.",
  applicationName: "Faseh",
  appleWebApp: { capable: true, title: "Faseh", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#17132b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        <PwaRegister />
        <CloudSync />
      </body>
    </html>
  );
}

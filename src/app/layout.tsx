import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { CloudWiseProvider } from "@/hooks/useCloudWise";
import { ToastProvider } from "@/components/ui/Toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CLOUDWISE — Every workload has an optimal cloud.",
    template: "%s · CLOUDWISE",
  },
  description:
    "Cloud cost intelligence, service-model advisor, and 24-hour elasticity simulator built for ABES Cloud Hackathon 2026.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#101010] text-[#F2EEE6] antialiased selection:bg-[#FF5722]/30 selection:text-[#F2EEE6]">
        <ToastProvider>
          <CloudWiseProvider>{children}</CloudWiseProvider>
        </ToastProvider>
      </body>
    </html>
  );
}

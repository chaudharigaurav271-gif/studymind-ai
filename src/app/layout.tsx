import type { Metadata } from "next";
import "./globals.css";
import { StudyProvider } from "@/context/StudyContext";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "STUDYMIND AI — Your Personal AI Learning Brain",
  description:
    "Premium AI-powered educational workspace with smart notes, visual knowledge maps, weakness diagnostics, and Teach Me mode.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <StudyProvider>
          <AppShell>{children}</AppShell>
        </StudyProvider>
      </body>
    </html>
  );
}

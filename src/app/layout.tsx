import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "nopaiseh",
  description: "私人事务面板",
  applicationName: "nopaiseh",
  appleWebApp: {
    title: "nopaiseh",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" un-h="full" un-antialiased="">
      <body un-min="h-full" un-flex="~ col">{children}</body>
    </html>
  );
}

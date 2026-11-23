import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

export const metadata: Metadata = {
  title: "هم‌وند | پنل مدیریت",
  description: "پنل مدیریت هم‌وند",
};

const bakh = localFont({
  src: [
    {
      path: "./fonts/YekanBakhFaNum-VF.woff",
    },
  ],
});

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${bakh.className} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

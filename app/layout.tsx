import type { Metadata } from "next";
import { Geist, Geist_Mono, Lora, Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "@/components/UI/tokens.css";
import "@/components/palace/image-frame.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const editorial = Lora({
  variable: "--font-editorial",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const vietnameseBody = Be_Vietnam_Pro({ variable: "--font-vietnamese-body", subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], display: "swap" });

const fieldMono = JetBrains_Mono({ variable: "--font-field-mono", subsets: ["latin", "vietnamese"], display: "swap" });

export const metadata: Metadata = {
  title: "Culture Hunt — Chạm di sản, mở hành trình",
  description:
    "Biến mỗi chuyến đi bảo tàng thành một cuộc phiêu lưu. Quét hiện vật, giải mã câu chuyện và sưu tầm những dấu ấn di sản.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} ${editorial.variable} ${vietnameseBody.variable} ${fieldMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

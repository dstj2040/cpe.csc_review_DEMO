import type { Metadata } from "next";
// 🌟 1. นำเข้าฟอนต์จาก next/font/google (เปลี่ยนชื่อเป็น Sarabun หรือ Kanit ได้ตามชอบครับ)
import { Noto_Sans_Thai } from "next/font/google"; 
import "./globals.css";

// 🌟 2. ตั้งค่าตัวแปรฟอนต์
const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"], // เลือกความหนาของตัวอักษรที่จะใช้
  variable: "--font-noto", // กำหนดชื่อตัวแปร CSS Variable
});

export const metadata: Metadata = {
  title: "CPE CSC Course Review",
  description: "ระบบรีวิววิชาเรียนและกระดานถามตอบ",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // 🌟 3. ใส่ชื่อตัวแปรลงใน className ของ html และ body
    <html lang="th" className={notoSansThai.variable}>
      <body className={notoSansThai.className}>
        {children}
      </body>
    </html>
  );
}
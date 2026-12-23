import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://oma-pulse.vercel.app"),
  title: {
    default: "نبض | رؤية أوضح لأحداث أنظمتك",
    template: "%s | نبض"
  },
  description: "نبض منصة عربية لاستقبال أحداث الأنظمة ومعالجتها وتحليلها في الوقت الفعلي، واكتشاف الحالات الشاذة وإدارة التنبيهات من مكان واحد.",
  applicationName: "نبض",
  category: "technology",
  openGraph: {
    type: "website",
    locale: "ar",
    siteName: "نبض",
    title: "نبض | رؤية أوضح لأحداث أنظمتك",
    description: "منصة عربية لمراقبة الأحداث وتحليلها في الوقت الفعلي."
  },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  themeColor: "#0b0d10",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
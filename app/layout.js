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

export const metadata = {
  title: "ZENOVA Clinic | Doctor Appointment Booking",
  description:
    "Book appointments with top doctors in Pakistan. ZENOVA Clinic offers easy online appointment scheduling, patient management system, and a powerful admin dashboard. Built with Next.js 14, MongoDB, and Tailwind CSS. Powered by ZENOVA Digital Solutions.",
  openGraph: {
    title: "ZENOVA Clinic | Doctor Appointment Booking",
    description:
      "Book appointments with top doctors in Pakistan. ZENOVA Clinic offers easy online appointment scheduling, patient management system, and a powerful admin dashboard. Built with Next.js 14, MongoDB, and Tailwind CSS. Powered by ZENOVA Digital Solutions.",
    url: "https://zenova-demo-clinic.vercel.app",
    images: [
      {
        url: "https://zenova-demo-clinic.vercel.app/og-image.png",
        width: 1200,
        height: 630,
      },
    ],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        {/* Demo notice: this is a sample site built by ZENOVA Digital Solutions */}
        <div
          role="note"
          className="fixed bottom-6 left-4 z-50 max-w-[70vw] sm:max-w-sm rounded-full bg-slate-900/90 px-4 py-2 text-xs text-white shadow-lg"
        >
          Demo website by ZENOVA Digital Solutions. Doctor, reviews and contact details are sample content.
        </div>
      </body>
    </html>
  );
}

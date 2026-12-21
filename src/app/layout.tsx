import type { Metadata, Viewport } from "next";
import { Anybody, Onest, VT323 } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";

const anybody = Anybody({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-anybody",
});
const onest = Onest({ subsets: ["latin"], variable: "--font-onest" });
const vt323 = VT323({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-vt323",
});

export const metadata: Metadata = {
  title: "EfeEfe - Una foto al día",
  description:
    "Sube una foto al día y deja que tus amigos firmen tu libro de visitas.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${anybody.variable} ${onest.variable} ${vt323.variable}`}
    >
      <body className="min-h-screen font-sans text-base">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Barlow, DM_Sans, Geist, Geist_Mono, Inter, Nunito, Roboto } from "next/font/google";
import "./globals.css";
import { SelectionProvider } from "@/components/labels/SelectionContext";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const labelInter = Inter({
  variable: "--font-label-inter",
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
});

const labelRoboto = Roboto({
  variable: "--font-label-roboto",
  subsets: ["latin"],
  weight: ["400", "700", "900"],
});

const labelDmSans = DM_Sans({
  variable: "--font-label-dm-sans",
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
});

const labelBarlow = Barlow({
  variable: "--font-label-barlow",
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
});

const labelNunito = Nunito({
  variable: "--font-label-nunito",
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "MuscleZone Preisschild-Generator",
  description: "Preisschilder aus helloCash erzeugen und als A4-Bogen drucken.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="de"
      className={`${geistSans.variable} ${geistMono.variable} ${labelInter.variable} ${labelRoboto.variable} ${labelDmSans.variable} ${labelBarlow.variable} ${labelNunito.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <SelectionProvider>{children}</SelectionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

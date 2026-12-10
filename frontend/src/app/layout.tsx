import type { Metadata } from "next";
import { playfair, cormorant, inter, manrope, poppins, lufga } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Q Albums | Premium Luxury Wedding Albums",
  description: "Fine art handcrafted premium wedding albums. Made with passion, tailored for eternity. Kuwait's premier custom wedding studio in Sharq.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${playfair.variable} ${cormorant.variable} ${inter.variable} ${manrope.variable} ${poppins.variable} ${lufga.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-warm-white text-charcoal font-sans antialiased">
        {children}
      </body>
    </html>
  );
}




import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import { SITE_URL } from "@/config";
import "./globals.css";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Instrument_Serif({ variable: "--font-instrument", subsets: ["latin"], weight: "400" });

const title = "zecline · Pay with ZEC where they ask for USDT";
const description =
  "Pay shops that ask for USDT, USDC or BNB with your Zcash, straight from Noir Wallet. The shop gets the exact amount and changes nothing.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  applicationName: "zecline",
  keywords: ["Zcash", "ZEC", "pay with ZEC", "Zcash payments", "BNB Chain", "USDT", "Noir Wallet", "NEAR Intents"],
  authors: [{ name: "0xPierre", url: "https://x.com/0xPierre_com" }],
  creator: "0xPierre",
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "en_US", siteName: "zecline", url: "/", title, description },
  twitter: { card: "summary_large_image", creator: "@0xPierre_com", title, description },
  referrer: "no-referrer",
};

export const viewport: Viewport = { themeColor: "#0c0b0a", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}

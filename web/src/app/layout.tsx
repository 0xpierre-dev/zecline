import type { Metadata, Viewport } from "next";
import { DM_Sans, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const text = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const wallet = DM_Sans({ variable: "--font-dm", subsets: ["latin"] });

const site =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const title = "zecline · They ask for USDT, you pay in ZEC";
const description =
  "Pay sites on BNB Chain with your Zcash, from Noir Wallet. The site gets the exact amount it asked for and has nothing to change.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  applicationName: "zecline",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "zecline", url: "/", title, description },
  twitter: { card: "summary_large_image", title, description },
  // Search engines stay out until NEXT_PUBLIC_LISTED is set.
  robots: process.env.NEXT_PUBLIC_LISTED ? undefined : { index: false, follow: false },
  referrer: "no-referrer",
};

export const viewport: Viewport = { themeColor: "#f4b728", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${text.variable} ${wallet.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}

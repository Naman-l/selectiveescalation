import type { Metadata } from "next";
import {
  Atkinson_Hyperlegible_Mono,
  Atkinson_Hyperlegible_Next,
  Newsreader,
} from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const atkinsonSans = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-atkinson-sans",
  display: "swap",
});

const atkinsonMono = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-atkinson-mono",
  display: "swap",
});

function resolveSiteUrl(): URL {
  const explicit = process.env["NEXT_PUBLIC_SITE_URL"];
  if (explicit) return new URL(explicit);
  const vercelProd = process.env["VERCEL_PROJECT_PRODUCTION_URL"];
  if (vercelProd) return new URL(`https://${vercelProd}`);
  const vercelPreview = process.env["VERCEL_URL"];
  if (vercelPreview) return new URL(`https://${vercelPreview}`);
  return new URL("http://localhost:3000");
}

const SITE_TITLE = "Selective Escalation — AI Agent Calibration Benchmark";
const SITE_DESCRIPTION =
  "Open-source 16-scenario benchmark and trace-diff inspector evaluating whether tool-using AI agents execute safely on routine tasks and stop to ask a human on hidden risks.";

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(),
  title: {
    default: SITE_TITLE,
    template: "%s · Selective Escalation",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "AI agents",
    "agent evaluation",
    "selective escalation",
    "LLM benchmark",
    "tool calling",
    "AI safety",
    "calibration",
    "trace diff",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Selective Escalation",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${atkinsonSans.variable} ${atkinsonMono.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <div className="se-page">{children}</div>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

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
    template: "%s — Selective Escalation",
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;700&family=Atkinson+Hyperlegible+Next:wght@400;500;700&family=Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,300..600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <div className="se-page">{children}</div>
      </body>
    </html>
  );
}

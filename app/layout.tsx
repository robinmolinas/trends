import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { Bar, Toast } from "@/components/chrome";
import { MotionRuntime } from "@/components/motion";
import { CREDITS, NP } from "@/lib/data";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--f-archivo" });

const SITE = process.env.SITE_URL || "https://trends-lime.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Trends Atlas: what 2027 means for you", template: "%s · Trends Atlas" },
  description: "What the 2027 trends mean for your industry and role, how the 2026 forecasts did, and every trend from two years of published reports.",
  authors: [{ name: "Robin Molinas" }],
  creator: "Robin Molinas",
  openGraph: { type: "website", siteName: "Trends Atlas", images: ["/img/sovereign-ai-compute-960.webp"] },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0e0e13" }],
};

const THEME_INIT = `try{var t=localStorage.getItem("atlas-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <MotionRuntime />
        <a className="skip" href="#main">Skip to content</a>
        <Bar />
        <main id="main">{children}</main>
        <footer>
          <div className="wrap">
            <div>
              <h2>How it works</h2>
              <p>A trend&apos;s position is its share of all the links between trends and reports in that year. {NP} predictions from 2026 were checked against dated evidence up to 15 December 2026. Facts on the For you cards come from the reports, with sources named; headlines, readings and moves are ours. Ask answers from the same evidence only.</p>
            </div>
            <div>
              <h2>Photographs</h2>
              <p className="cred">From Wikimedia Commons, Rawpixel and StockSnap, under Creative Commons licences or CC0, tinted for this site. Each tinted version is shared under its original licence.</p>
              <details>
                <summary>Photo credits</summary>
                <div className="cred">
                  {CREDITS.map((c) => (
                    <div key={c.trend}>{c.trend}: {c.page ? <a href={c.page} rel="noopener">{c.title || "photo"}</a> : c.title || "photo"} by {c.creator}, <a href={c.license_url} rel="noopener">{c.license}</a></div>
                  ))}
                </div>
              </details>
            </div>
            <p className="colophon">Built by Robin Molinas · Trends Atlas</p>
          </div>
        </footer>
        <Toast />
      </body>
    </html>
  );
}

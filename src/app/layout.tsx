import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { site } from "@/config/site";
import { themeScript } from "@/lib/theme";
import "./globals.css";

/** One typeface with every weight and width in between. The design of this site is made of nothing else. */
const anek = localFont({
  src: "./fonts/anek-latin.woff2",
  variable: "--font-anek",
  weight: "100 800",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});
/** Letters for Polish, Turkish, Czech and others. Browsers only load it when a page needs one of them. */
const anekMore = localFont({
  src: "./fonts/anek-latin-ext.woff2",
  variable: "--font-anek-more",
  weight: "100 800",
  declarations: [
    { prop: "font-stretch", value: "75% 125%" },
    { prop: "unicode-range", value: "U+0100-0131, U+0134-0148, U+014A-017E, U+0218-021B, U+1E9E, U+2020-2021, U+2030, U+2122" },
  ],
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.author.name, url: site.author.github }],
  creator: site.author.name,
  openGraph: { type: "website", url: "/", siteName: site.name, title: site.title, description: site.description, locale: "en" },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6c9cf" },
    { media: "(prefers-color-scheme: dark)", color: "#1d1e0b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light" className={`${anek.variable} ${anekMore.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip" href="#content">
          Skip to the content
        </a>
        {children}
      </body>
    </html>
  );
}

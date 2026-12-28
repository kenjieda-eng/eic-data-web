import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import EnSeriesTable from "@/components/EnSeriesTable";
import { fetchCatalog } from "@/lib/catalog";
import { SERIES_EN, SERIES_EN_GROUPS } from "@/lib/series-en";

// 英語の系列一覧 /en/catalog（2026-12 英語対応 第 2 段階）。
// 主要系列の英語名は src/lib/series-en.ts の辞書。日本語のカタログ（/catalog）と同じ内容ではないので
// hreflang の対は出さない（canonical だけ）。英文は AI で下書きし、AI が確認したもの（2026-12-28）。末尾の注記もそのとおりに書く。

const LINK_CLASS = "text-sky-700 underline hover:text-sky-800";
const TITLE =
  "Japan Power Market Series in English — JEPX, Balancing, Capacity, LTDA | EIC Data";
const OG_TITLE = "Japan power market series, with English names";
const OG_IMAGE = "/api/og/page/en-catalog";
const DESCRIPTION = `English names, units, and data ranges for ${SERIES_EN.size} key series on Japan's power market: JEPX day-ahead prices and spreads for all nine areas, balancing market prices, capacity market and LTDA results, non-fossil certificates, generation, fuel, and FX.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/en/catalog",
    // alternates はページ側が layout 側を丸ごと置き換えるため、RSS 自動発見を再掲。
    types: { "application/rss+xml": "/feed.xml" },
  },
  openGraph: {
    title: OG_TITLE,
    description: DESCRIPTION,
    type: "website",
    siteName: "EIC Data",
    url: "/en/catalog",
    locale: "en_US",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
};

export default async function EnCatalogPage() {
  const catalog = await fetchCatalog();
  const byId = new Map(catalog.indicators.map((i) => [i.id, i]));

  return (
    <Container size="wide" className="py-10">
      <article
        lang="en"
        className="max-w-3xl mx-auto text-[15px] leading-7 text-slate-800"
      >
        <p className="text-sm">
          <Link href="/en" className={LINK_CLASS}>
            EIC Data in English
          </Link>
        </p>
        <h1 className="mt-2 text-2xl md:text-3xl font-semibold text-ink tracking-tight">
          Japan power market series, with English names
        </h1>

        <p className="mt-5">
          English names for {SERIES_EN.size} key series on EIC Data. Each name
          opens the series page (in Japanese) with an interactive chart of the
          full history, summary statistics, and metadata. The data ranges
          update automatically.
        </p>
        <p className="mt-4">
          The full catalog of {catalog.indicator_count} series is at{" "}
          <Link href="/catalog" className={LINK_CLASS}>
            /catalog
          </Link>{" "}
          (in Japanese). Any series can be downloaded through the JSON API or
          the bulk CSV download; see{" "}
          <Link href="/en#data-access" className={LINK_CLASS}>
            Data access
          </Link>
          . For the terms used here, see the{" "}
          <Link href="/en/glossary" className={LINK_CLASS}>
            glossary
          </Link>
          .
        </p>

        <nav aria-label="Series groups" className="mt-6 text-sm">
          <p className="font-semibold text-slate-600">On this page</p>
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {SERIES_EN_GROUPS.map((g) => (
              <li key={g.slug}>
                <a href={`#${g.slug}`} className={LINK_CLASS}>
                  {g.short}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <EnSeriesTable
          groups={SERIES_EN_GROUPS}
          indicators={byId}
          withAnchors
        />

        <p className="mt-3 text-sm text-slate-600">
          JPY/ΔkW per 30 min is the price of holding 1 kW of balancing capacity
          (ΔkW) for one 30-minute slot. FY is Japan&apos;s fiscal year,
          April–March (FY2025 = April 2025–March 2026). Each series follows its
          source&apos;s terms (JEPX, EPRX, OCCTO, and others); check the license
          on the series page.
        </p>
        <p className="mt-3 text-sm text-slate-600">
          The English on this page was drafted and checked with AI assistance.
          If it differs from the Japanese pages, the Japanese pages prevail.
        </p>
      </article>
    </Container>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import Container from "@/components/Container";
import EnSeriesTable from "@/components/EnSeriesTable";
import { canonicalDomain, fetchCatalog } from "@/lib/catalog";
import { COMPARE_MAX_SERIES } from "@/lib/compare-helpers";
import { GLOSSARY_EN_TERMS } from "@/lib/glossary-en";
import { INSIGHTS } from "@/lib/insights";
import {
  EN_KEY_SERIES_IDS,
  SERIES_EN,
  pickSeriesEnGroups,
} from "@/lib/series-en";

// 英語ページ /en（D-019 英語版パイロット。2026-07-12 PR #136 で公開）。
// 2026-12 改訂（英語対応 第 1 段階）:
// - 系列数・ドメイン数・Insight 本数を catalog / INSIGHTS から出す（手書きの件数が古くなっていたため）
// - 主要系列の英語名つき一覧を追加
// - 「単位も英語」という誤った説明を直し、日本語のページで出会う用語の対訳 JA_TERMS を追加
// - hreflang（ja / en / x-default）と英語の OG・X カード（/api/og/page/en）を設定
// 2026-12 第 2 段階: 主要系列の英語名は辞書 src/lib/series-en.ts に移し（/en/catalog と共用）、
// 表は EnSeriesTable で描く。英語の系列一覧 /en/catalog と用語集 /en/glossary へ案内する。
// 英文は AI で下書きし、編集担当が確認したもの。2026-07 版の原稿は docs/en-landing-copy-2026-07-12.md。

const LINK_CLASS = "text-sky-700 underline hover:text-sky-800";
const H2_CLASS = "mt-8 mb-3 text-lg md:text-xl font-semibold text-ink";

const TITLE = "Japan Power Market Data — JEPX, Balancing, Capacity | EIC Data";
const OG_TITLE = "EIC Data — Japan power market data, free and citable";
const OG_IMAGE = "/api/og/page/en";

export async function generateMetadata(): Promise<Metadata> {
  const catalog = await fetchCatalog();
  const description = `Free, citable data on Japan's power market: JEPX day-ahead prices for all nine areas, balancing and capacity market results, fuel, and FX. ${catalog.indicator_count} series with primary sources, CSV and JSON API.`;
  return {
    title: TITLE,
    description,
    alternates: {
      canonical: "/en",
      languages: { ja: "/", en: "/en", "x-default": "/en" },
      // alternates はページ側が layout 側を丸ごと置き換えるため、RSS 自動発見を再掲。
      types: { "application/rss+xml": "/feed.xml" },
    },
    openGraph: {
      title: OG_TITLE,
      description,
      type: "website",
      siteName: "EIC Data",
      url: "/en",
      locale: "en_US",
      alternateLocale: ["ja_JP"],
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_TITLE }],
    },
    twitter: {
      card: "summary_large_image",
      title: OG_TITLE,
      description,
      images: [OG_IMAGE],
    },
  };
}

// 日本語のページで出会う用語の対訳（用語は docs の英訳表に合わせる）。
const JA_TERMS: { ja: string; en: string }[] = [
  { ja: "名称・単位・頻度", en: "name, unit, frequency" },
  { ja: "日次・月次・年次", en: "daily, monthly, annual" },
  { ja: "出典・発行元", en: "source, publisher" },
  { ja: "ライセンス", en: "license" },
  { ja: "円・¥", en: "JPY (yen)" },
  { ja: "年度", en: "fiscal year, April–March (FY2025 = April 2025–March 2026)" },
  { ja: "エリアプライス", en: "area price (JEPX)" },
  { ja: "需給調整市場", en: "balancing market" },
  { ja: "一次調整力", en: "primary balancing capacity (FCR)" },
  { ja: "容量市場", en: "capacity market" },
  {
    ja: "長期脱炭素電源オークション",
    en: "Long-Term Decarbonized Capacity Auction (LTDA)",
  },
  { ja: "蓄電池", en: "battery storage" },
];

export default async function EnLandingPage() {
  const catalog = await fetchCatalog();
  const byId = new Map(catalog.indicators.map((i) => [i.id, i]));
  const domainCount = new Set(
    catalog.indicators.map((i) => canonicalDomain(i.domain)),
  ).size;

  return (
    <Container size="wide" className="py-10">
      <article
        lang="en"
        className="max-w-3xl mx-auto text-[15px] leading-7 text-slate-800"
      >
        <h1 className="text-2xl md:text-3xl font-semibold text-ink tracking-tight">
          EIC Data — Japan power market data, free and citable
        </h1>

        <p className="mt-5">
          EIC Data is a free data site run by the Energy Information Center (
          <span lang="ja">一般社団法人エネルギー情報センター</span>), a Japanese
          non-profit organization. We collect statistics on Japan&apos;s power
          market, fuels, and finance in one place and one format, each series
          with its primary source and license, so that analysts, researchers,
          and journalists can use and cite them with confidence.
        </p>
        <p className="mt-4">
          The site is written in Japanese. This page explains in English what is
          available and how to get it. Series IDs, API fields, and CSV headers
          are in English; series names, and the units of many series, appear in
          Japanese (<span lang="ja">円</span> and ¥ both mean JPY). The key
          series table and the term list below help you find your way.
        </p>

        <h2 className={H2_CLASS}>What&apos;s inside</h2>
        <ul className="list-disc list-outside pl-5 space-y-2">
          <li>
            <strong>
              {catalog.indicator_count} data series in {domainCount} domains
            </strong>
            , refreshed every morning (Japan time) from primary sources; each
            series updates as often as its source publishes (daily, monthly,
            quarterly, or annually). The core is Japan&apos;s power market:
            JEPX day-ahead prices for all nine
            areas, balancing market (EPRX) results, capacity market and Long-Term
            Decarbonized Capacity Auction (LTDA) results (OCCTO), and generation
            statistics (METI). Around it: international fuel prices (LNG,
            natural gas, crude oil, coal; World Bank), FX and JGB yields, regional
            weather (JMA), the major power utilities&apos; financial results,
            technology cost benchmarks (NREL ATB), EU ETS, and international
            comparisons (Ember).
          </li>
          <li>
            <strong>Series pages</strong> (
            <Link href="/catalog" className={LINK_CLASS}>
              /catalog
            </Link>
            , in Japanese): an interactive chart of the full history, summary
            statistics, and metadata — source, license, frequency, unit, and
            notes.
          </li>
          <li>
            <strong>English pages</strong>: {SERIES_EN.size} key series with
            English names (
            <Link href="/en/catalog" className={LINK_CLASS}>
              /en/catalog
            </Link>
            ) and a glossary of {GLOSSARY_EN_TERMS.length} power market terms (
            <Link href="/en/glossary" className={LINK_CLASS}>
              /en/glossary
            </Link>
            ).
          </li>
          <li>
            <strong>{INSIGHTS.length} data-driven analyses</strong>{" "}
            (&quot;Insights&quot;, in Japanese;{" "}
            <Link href="/insight" className={LINK_CLASS}>
              /insight
            </Link>
            ), including a primer on how Japan&apos;s power markets work — the
            JEPX day-ahead market, area prices, the capacity and balancing
            markets, imbalance settlement, and non-fossil certificates (
            <Link href="/insight/guide" className={LINK_CLASS}>
              /insight/guide
            </Link>
            ).
          </li>
          <li>
            <strong>A daily morning brief</strong> (
            <Link href="/today" className={LINK_CLASS}>
              /today
            </Link>
            , in Japanese), generated automatically from the latest data.
          </li>
        </ul>

        <h2 className={H2_CLASS}>Key series for Japan&apos;s power market</h2>
        <p>
          English names for frequently used series. Each name opens the series
          page (in Japanese) with its chart and metadata. The data ranges update
          automatically.
        </p>
        <EnSeriesTable
          groups={pickSeriesEnGroups(EN_KEY_SERIES_IDS)}
          indicators={byId}
        />
        <p className="mt-3 text-sm text-slate-600">
          JPY/ΔkW per 30 min is the price of holding 1 kW of balancing capacity
          (ΔkW) for one 30-minute slot. FY is Japan&apos;s fiscal year, April–March
          (FY2025 = April 2025–March 2026).
        </p>
        <p className="mt-3">
          All {SERIES_EN.size} series with English names — every JEPX area,
          every balancing market product, and more — are on the{" "}
          <Link href="/en/catalog" className={LINK_CLASS}>
            English series list
          </Link>
          .
        </p>

        <h2 className={H2_CLASS}>Japanese terms you will see</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
          {JA_TERMS.map((t) => (
            <Fragment key={t.ja}>
              <dt lang="ja" className="text-slate-700">
                {t.ja}
              </dt>
              <dd className="text-slate-800">{t.en}</dd>
            </Fragment>
          ))}
        </dl>
        <p className="mt-3 text-sm">
          More market terms are explained in the{" "}
          <Link href="/en/glossary" className={LINK_CLASS}>
            glossary
          </Link>
          .
        </p>

        <h2 className={H2_CLASS}>How to cite</h2>
        <p>
          Series pages and articles have a citation button (BibTeX, Chicago,
          APA), and{" "}
          <Link href="/cite" className={LINK_CLASS}>
            /cite
          </Link>{" "}
          covers the whole site. A general form:
        </p>
        <blockquote className="mt-3 border-l-4 border-slate-300 pl-4 text-subink italic">
          EIC Data (Energy Information Center). &lt;year&gt;. &quot;&lt;page
          title&gt;.&quot; Accessed &lt;date&gt;.
          https://data.eic-jp.org/&lt;path&gt;.
        </blockquote>
        <p className="mt-3">
          When you use a data series, please also cite its primary source, shown
          as <span lang="ja">出典</span> (source) on the series page.
        </p>
        <p className="mt-3">
          Licenses: our own text — articles and explanations — is licensed under{" "}
          <strong>CC BY 4.0</strong>. Each data series follows its source&apos;s
          terms, and series under a provider&apos;s own terms (JEPX, OCCTO,
          EPRX, JMA, METI, the Bank of Japan, and others) are not CC BY.
          Check <span lang="ja">ライセンス</span> (license) on each series page;
          section 9 of the{" "}
          <Link href="/methodology#methodology-sec-9" className={LINK_CLASS}>
            methodology page
          </Link>{" "}
          (in Japanese) explains each license.
        </p>

        <h2 id="data-access" className={`scroll-mt-4 ${H2_CLASS}`}>
          Data access
        </h2>
        <p>Everything is free. No sign-up or API key is needed.</p>
        <ul className="mt-3 list-disc list-outside pl-5 space-y-2">
          <li>
            Series catalog with charts and metadata:{" "}
            <Link href="/catalog" className={LINK_CLASS}>
              https://data.eic-jp.org/catalog
            </Link>
          </li>
          <li>
            JSON API, one series per request:{" "}
            <code className="font-mono text-[13px]">
              https://data.eic-jp.org/api/indicator/&lt;series-id&gt;
            </code>
            . Add <code className="font-mono text-[13px]">?from=YYYY-MM-DD&amp;to=YYYY-MM-DD</code>{" "}
            to limit the period. Each response carries the series&apos; unit,
            source, and license, with the values in{" "}
            <code className="font-mono text-[13px]">data</code> as{" "}
            <code className="font-mono text-[13px]">{"{ date, value }"}</code>{" "}
            pairs. The API is rate-limited, so please keep requests modest.
          </li>
          <li>
            Bulk download, all series as CSV in one ZIP:{" "}
            <a
              href="https://data.eic-jp.org/download/all"
              className={LINK_CLASS}
            >
              https://data.eic-jp.org/download/all
            </a>{" "}
            (one file per series with the columns{" "}
            <code className="font-mono text-[13px]">date</code>,{" "}
            <code className="font-mono text-[13px]">indicator_id</code>,{" "}
            <code className="font-mono text-[13px]">region</code>,{" "}
            <code className="font-mono text-[13px]">value</code>, and{" "}
            <code className="font-mono text-[13px]">source_url</code>, plus a
            series list and the full metadata).
          </li>
          <li>
            Comparison tool (overlay up to {COMPARE_MAX_SERIES} series):{" "}
            <Link href="/compare" className={LINK_CLASS}>
              https://data.eic-jp.org/compare
            </Link>
          </li>
        </ul>

        <h2 className={H2_CLASS}>Notes</h2>
        <ul className="list-disc list-outside pl-5 space-y-2">
          <li>
            All content on this site describes <strong>historical data only</strong>.
            Nothing here constitutes investment, trading, or business advice.
          </li>
          <li>
            The English on this page was drafted with AI assistance and checked by
            the editor. If it differs from the Japanese pages, the Japanese pages
            prevail.
          </li>
          <li>
            Operated by the Energy Information Center (Tokyo, Japan) —{" "}
            <a href="https://eic-jp.org/" className={LINK_CLASS}>
              https://eic-jp.org/
            </a>{" "}
            (Japanese).
          </li>
        </ul>
      </article>
    </Container>
  );
}

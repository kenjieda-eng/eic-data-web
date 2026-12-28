import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import { GLOSSARY_TERMS } from "@/app/glossary/data";
import { GLOSSARY_EN_SECTIONS, GLOSSARY_EN_TERMS } from "@/lib/glossary-en";
import { seriesEnLabel } from "@/lib/series-en";

// 英語の用語集 /en/glossary（2026-12 英語対応 第 2 段階）。データは src/lib/glossary-en.ts。
// 日本語の用語集（/glossary）の訳ではない（用語の範囲が違う）ので hreflang の対は出さない。
// 英文は AI で下書きし、AI が確認したもの（2026-12-28）。末尾の注記もそのとおりに書く。

const LINK_CLASS = "text-sky-700 underline hover:text-sky-800";
const TITLE =
  "Japan Power Market Glossary — JEPX, Balancing, Capacity Terms in English | EIC Data";
const OG_TITLE = "Japan power market glossary";
const OG_IMAGE = "/api/og/page/en-glossary";
const DESCRIPTION = `Short English explanations of ${GLOSSARY_EN_TERMS.length} terms in Japan's power market — JEPX and area prices, market splitting, the balancing market (FCR to RR-FIT), the capacity market, the LTDA, and non-fossil certificates — with the Japanese terms used on the site.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/en/glossary",
    // alternates はページ側が layout 側を丸ごと置き換えるため、RSS 自動発見を再掲。
    types: { "application/rss+xml": "/feed.xml" },
  },
  openGraph: {
    title: OG_TITLE,
    description: DESCRIPTION,
    type: "website",
    siteName: "EIC Data",
    url: "/en/glossary",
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

const JA_NAME_BY_SLUG = new Map(GLOSSARY_TERMS.map((t) => [t.slug, t.name]));

export default function EnGlossaryPage() {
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
          Japan power market glossary
        </h1>

        <p className="mt-5">
          {/* 数の直後の空白は {" "} で明示する（同じ文字列に &apos; などの実体参照があると、
              Next の SWC が式の直後の空白を落とすため。2026-12 に確認） */}
          Short explanations of {GLOSSARY_EN_TERMS.length}{" "}
          terms you will meet on EIC Data and in Japan&apos;s power market.
          Each entry shows the
          Japanese term as it appears on the site, with links to related series
          and to the fuller Japanese entry where there is one. For English names
          of the series themselves, see the{" "}
          <Link href="/en/catalog" className={LINK_CLASS}>
            series list
          </Link>
          .
        </p>

        <nav aria-label="Glossary sections" className="mt-6 text-sm">
          <p className="font-semibold text-slate-600">On this page</p>
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {GLOSSARY_EN_SECTIONS.map((s) => (
              <li key={s.slug}>
                <a href={`#${s.slug}`} className={LINK_CLASS}>
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {GLOSSARY_EN_SECTIONS.map((section) => (
          <section key={section.slug} aria-labelledby={section.slug}>
            <h2
              id={section.slug}
              className="scroll-mt-4 mt-8 mb-2 text-lg md:text-xl font-semibold text-ink"
            >
              {section.title}
            </h2>
            <dl>
              {section.terms.map((t) => (
                <div
                  key={t.slug}
                  id={t.slug}
                  className="scroll-mt-4 border-t border-slate-200 py-3"
                >
                  <dt className="font-semibold text-ink">
                    {t.term}
                    <span
                      lang="ja"
                      className="ml-2 text-sm font-normal text-slate-500"
                    >
                      {t.ja}
                    </span>
                  </dt>
                  <dd className="mt-1">
                    {t.definition}
                    {t.related && t.related.length > 0 && (
                      <span className="mt-1 block text-sm text-slate-600">
                        Related series:{" "}
                        {t.related.map((id, i) => (
                          <span key={id}>
                            {i > 0 && " · "}
                            <Link href={`/catalog/${id}`} className={LINK_CLASS}>
                              {seriesEnLabel(id) ?? id}
                            </Link>
                          </span>
                        ))}
                      </span>
                    )}
                    {t.jaSlug && (
                      <span className="mt-1 block text-sm text-slate-600">
                        Japanese entry:{" "}
                        <Link
                          href={`/glossary/${t.jaSlug}`}
                          lang="ja"
                          className={LINK_CLASS}
                        >
                          {JA_NAME_BY_SLUG.get(t.jaSlug) ?? t.jaSlug}
                        </Link>
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        <p className="mt-8 text-sm text-slate-600">
          The English on this page was drafted and checked with AI assistance.
          If it differs from the Japanese pages, the Japanese pages prevail.
        </p>
      </article>
    </Container>
  );
}

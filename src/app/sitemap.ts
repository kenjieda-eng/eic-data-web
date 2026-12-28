import type { MetadataRoute } from "next";
import { DOMAINS } from "./domain/data";
import { GLOSSARY_TERMS } from "./glossary/data";
import { fetchCatalog } from "@/lib/catalog";
import { INSIGHTS } from "@/lib/insights";
import { listMorningSummaryDates } from "@/lib/morning-summary";

const SITE_URL = "https://data.eic-jp.org";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const catalog = await fetchCatalog();
  const morningDates = listMorningSummaryDates();

  // hreflang（2026-12）: TOP と英語ページ /en を相互に指す。x-default は英語ページ。
  // ページ側（app/page.tsx・app/en/page.tsx）の alternates.languages と同じ組にそろえる。
  const langAlternates = {
    languages: {
      ja: `${SITE_URL}/`,
      en: `${SITE_URL}/en`,
      "x-default": `${SITE_URL}/en`,
    },
  };

  const fixed: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0, alternates: langAlternates },
    { url: `${SITE_URL}/en`, lastModified: now, changeFrequency: "weekly", priority: 0.5, alternates: langAlternates },
    // 英語の系列一覧・用語集（2026-12 第 2 段階）。日本語版と同じ内容ではないので hreflang の対は付けない
    { url: `${SITE_URL}/en/catalog`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE_URL}/en/glossary`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/today`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_URL}/watch`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${SITE_URL}/insight`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/insight/guide`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/insight/map`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/insight/network`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/markets`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${SITE_URL}/markets/balancing`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/catalog`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/domain`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/compare`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/playground`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${SITE_URL}/data-quality`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/methodology`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/glossary`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/search`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/whats-new`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/citation-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/usage-stats`, lastModified: now, changeFrequency: "daily", priority: 0.4 },
    { url: `${SITE_URL}/cite`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/map`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${SITE_URL}/today/archive`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/editorial-calendar`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${SITE_URL}/pipeline-status`, lastModified: now, changeFrequency: "daily", priority: 0.4 },
  ];

  const insightPages: MetadataRoute.Sitemap = INSIGHTS.map((i) => ({
    url: `${SITE_URL}/insight/${i.slug}`,
    lastModified: i.updated ? new Date(i.updated) : now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const catalogPages: MetadataRoute.Sitemap = catalog.indicators.map((ind) => ({
    url: `${SITE_URL}/catalog/${ind.id}`,
    lastModified: ind.updated_at ? new Date(ind.updated_at) : now,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  // SEO (2026-06-04): /embed/<id> は各ページに robots index:false (noindex) が
  // 入っているため sitemap から除外する。noindex ページを sitemap に載せず、
  // crawl budget を catalog / insight 本体へ集中させる (N8 の方針を更新)。

  const domainPages: MetadataRoute.Sitemap = DOMAINS.map((d) => ({
    url: `${SITE_URL}/domain/${d.id}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const glossaryPages: MetadataRoute.Sitemap = GLOSSARY_TERMS.map((t) => ({
    url: `${SITE_URL}/glossary/${t.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  const todayPages: MetadataRoute.Sitemap = morningDates.map((d) => ({
    url: `${SITE_URL}/today/${d}`,
    lastModified: new Date(d),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [
    ...fixed,
    ...insightPages,
    ...catalogPages,
    ...domainPages,
    ...glossaryPages,
    ...todayPages,
  ];
}

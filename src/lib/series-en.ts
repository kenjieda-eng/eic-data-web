/**
 * 英語ページ（/en・/en/catalog）用の、主要系列の英語名の辞書（2026-12 英語対応 第 2 段階）。
 *
 * - 英語名は web 側だけに持つ。pipeline の catalog には足さない（metadata の項目チェックに触れるうえ、
 *   catalog の JSON は Vercel のデータキャッシュの上限に近いため）。
 * - 系列 id は catalog-ids.test.ts が catalog の fixture と照合し、series-en.test.ts が
 *   重複・日本語の混入・件数を確かめる。
 * - 用語は英訳表（JEPX・EPRX・OCCTO・資源エネルギー庁の英語の公式名）に合わせる。需給調整市場の商品名は
 *   EPRX の英語ページの表記（Primary balancing capacity など。2026-12-28 に確認）。
 *   単位は JPY/kWh などで書き、¥ は使わない。
 * - 名前はグループの見出し・注記と合わせて読む前提で短くする。
 */
import type { Indicator } from "./catalog";

export interface SeriesEn {
  id: string;
  /** 英語名（グループの見出しと合わせて読む） */
  name: string;
  /** 英語の単位（JPY/kWh・JPY/ΔkW per 30 min など） */
  unit: string;
}

export interface SeriesEnGroup {
  /** /en/catalog#<slug> のアンカー */
  slug: string;
  title: string;
  /** 短い呼び名（用語集の関連リンクで「<short>: <name>」と出す） */
  short: string;
  /** 見出しの下に出す定義・注意 */
  note?: string;
  series: SeriesEn[];
}

/** JEPX のエリア（北から。表記は JEPX の英語ページのつづり） */
const JEPX_AREAS: [slug: string, name: string][] = [
  ["hokkaido", "Hokkaido"],
  ["tohoku", "Tohoku"],
  ["tokyo", "Tokyo"],
  ["chubu", "Chubu"],
  ["hokuriku", "Hokuriku"],
  ["kansai", "Kansai"],
  ["chugoku", "Chugoku"],
  ["shikoku", "Shikoku"],
  ["kyushu", "Kyushu"],
];

const BALANCING_UNIT = "JPY/ΔkW per 30 min";

/** 需給調整市場の商品（速い順）。id の末尾と英語名（EPRX の英語ページの表記。複合商品は EPRX の英語ページになく直訳） */
const BALANCING_PRODUCTS: [suffix: string, name: string][] = [
  ["primary", "Primary balancing capacity (FCR)"],
  ["secondary-1", "Secondary balancing capacity 1 (S-FRR)"],
  ["secondary-2", "Secondary balancing capacity 2 (FRR)"],
  ["tertiary-1", "Tertiary balancing capacity 1 (RR)"],
  ["tertiary-2", "Tertiary balancing capacity 2 (RR-FIT)"],
  ["composite", "Composite product"],
];

export const SERIES_EN_GROUPS: SeriesEnGroup[] = [
  {
    slug: "jepx-prices",
    title: "JEPX day-ahead market: prices",
    short: "JEPX prices",
    note: "Each value is the average of the day's 48 slots (30 minutes each). The system price ignores transmission limits between areas; area prices reflect market splitting.",
    series: [
      {
        id: "jepx-spot-system",
        name: "System price, daily average",
        unit: "JPY/kWh",
      },
      ...JEPX_AREAS.map(([slug, name]) => ({
        id: `jepx-spot-${slug}`,
        name: `${name} area price, daily average`,
        unit: "JPY/kWh",
      })),
    ],
  },
  {
    slug: "jepx-spreads",
    title: "JEPX day-ahead market: daily price spreads",
    short: "JEPX spreads",
    note: "Average of the day's 8 highest slots minus the average of the 8 lowest: a proxy for the spread of one 4-hour charge/discharge cycle, before losses and fees. Calculated by EIC Data, only for days with all 48 slots.",
    series: [
      {
        id: "jepx-spread-top8-system",
        name: "System price, daily spread",
        unit: "JPY/kWh",
      },
      ...JEPX_AREAS.map(([slug, name]) => ({
        id: `jepx-spread-top8-${slug}`,
        name: `${name} area price, daily spread`,
        unit: "JPY/kWh",
      })),
    ],
  },
  {
    slug: "balancing",
    title: "Balancing market (EPRX): average awarded price by month",
    short: "Balancing market",
    note: "Monthly averages as published by EPRX. Battery series have no value in months with no battery awards. Values for FY2026 come from the half-year report and may change when the full-year report is published.",
    series: BALANCING_PRODUCTS.flatMap(([suffix, name]) => [
      {
        id: `balancing-price-monthly-${suffix}`,
        name: `${name}, all resources`,
        unit: BALANCING_UNIT,
      },
      {
        id: `balancing-price-monthly-${suffix}-battery`,
        name: `${name}, batteries`,
        unit: BALANCING_UNIT,
      },
    ]),
  },
  {
    slug: "capacity",
    title: "Capacity market (OCCTO): main auction results by delivery year",
    short: "Capacity market",
    note: "The national price is EIC Data's average of the area prices, weighted by the capacity contracted in each area.",
    series: [
      {
        id: "capacity-main-auction-price-national",
        name: "Clearing price, national weighted average",
        unit: "JPY/kW",
      },
      {
        id: "capacity-main-auction-volume-total",
        name: "Contracted capacity, national total",
        unit: "kW",
      },
    ],
  },
  // 長期脱炭素電源オークションは落札容量と年額で 2 つに分ける（注記がそれぞれの行にだけ当たるように。
  // /en の主要系列の表は落札容量だけを出す）
  {
    slug: "ltda-capacity",
    title: "Long-Term Decarbonized Capacity Auction (LTDA, OCCTO): awarded capacity by auction year",
    short: "LTDA capacity",
    note: "Results of each auction round, by the fiscal year of bidding. The total is decarbonized resources plus LNG-fired plants.",
    series: [
      {
        id: "ltdc-awarded-total",
        name: "Total (decarbonized and LNG-fired)",
        unit: "kW",
      },
      {
        id: "ltdc-awarded-decarbon",
        name: "Decarbonized resources",
        unit: "kW",
      },
      {
        id: "ltdc-awarded-battery",
        name: "Battery storage",
        unit: "kW",
      },
      {
        id: "ltdc-awarded-lng",
        name: "LNG-fired",
        unit: "kW",
      },
    ],
  },
  {
    slug: "ltda-prices",
    title: "Long-Term Decarbonized Capacity Auction (LTDA, OCCTO): annual price per kW by auction year",
    short: "LTDA prices",
    note: "Total contract value divided by awarded capacity: a capacity-weighted average across awarded resources (prices of individual resources are not published). Not the auction's price cap.",
    series: [
      {
        id: "ltdc-weighted-avg-annual-price-decarbon",
        name: "Decarbonized resources",
        unit: "JPY/kW/year",
      },
      {
        id: "ltdc-weighted-avg-annual-price-lng",
        name: "LNG-fired",
        unit: "JPY/kW/year",
      },
    ],
  },
  {
    slug: "nonfossil",
    title: "Non-fossil certificates (JEPX auctions)",
    short: "Non-fossil certificates",
    note: "Clearing price at each auction; auctions are held four times a year.",
    series: [
      {
        id: "nonfossil-cert-fit-price",
        name: "FIT certificates",
        unit: "JPY/kWh",
      },
      {
        id: "nonfossil-cert-nonfit-re-price",
        name: "Non-FIT certificates with renewable designation",
        unit: "JPY/kWh",
      },
      {
        id: "nonfossil-cert-nonfit-price",
        name: "Non-FIT certificates without renewable designation",
        unit: "JPY/kWh",
      },
    ],
  },
  {
    slug: "generation",
    title: "Generation (METI, Electric Power Investigation Statistics)",
    short: "Generation",
    note: "Reported by electric utilities only. Rooftop solar and self-generation are not included, so totals are lower than the Japan-wide figures in the General Energy Statistics.",
    series: [
      {
        id: "meti-gen-total",
        name: "Electricity generated, total",
        unit: "GWh",
      },
      {
        id: "meti-gen-solar",
        name: "Electricity generated, solar",
        unit: "GWh",
      },
      {
        id: "meti-renewables-share",
        name: "Renewables share of generation",
        unit: "%",
      },
    ],
  },
  {
    slug: "fuel",
    title: "Fuel prices (World Bank Pink Sheet)",
    short: "Fuel",
    series: [
      {
        id: "fuel-lng-jp-cif",
        name: "Japan LNG import price (CIF)",
        unit: "USD/MMBtu",
      },
      {
        id: "fuel-crude-brent",
        name: "Crude oil, Brent",
        unit: "USD/bbl",
      },
      {
        id: "fuel-crude-dubai",
        name: "Crude oil, Dubai",
        unit: "USD/bbl",
      },
      {
        id: "fuel-coal-au",
        name: "Coal, Australian (Newcastle)",
        unit: "USD/t",
      },
    ],
  },
  {
    slug: "fx-rates",
    title: "FX and interest rates",
    short: "FX and rates",
    series: [
      {
        id: "fx-usdjpy-monthly-avg",
        name: "USD/JPY, monthly average (Bank of Japan)",
        unit: "JPY per USD",
      },
      {
        id: "jgb-10y-yield",
        name: "10-year JGB yield, newly issued (Ministry of Finance)",
        unit: "%",
      },
    ],
  },
];

/** id → 英語名・単位 */
export const SERIES_EN: ReadonlyMap<string, SeriesEn> = new Map(
  SERIES_EN_GROUPS.flatMap((g) => g.series.map((s) => [s.id, s] as const)),
);

/** id → グループの短い呼び名 */
const GROUP_SHORT_BY_ID: ReadonlyMap<string, string> = new Map(
  SERIES_EN_GROUPS.flatMap((g) => g.series.map((s) => [s.id, g.short] as const)),
);

/** 「<グループの短い呼び名>: <英語名>」（用語集の関連リンク用）。辞書にない id は undefined */
export function seriesEnLabel(id: string): string | undefined {
  const s = SERIES_EN.get(id);
  return s ? `${GROUP_SHORT_BY_ID.get(id)}: ${s.name}` : undefined;
}

/** /en のトップに出す主要 12 系列（並びは辞書の順で表示する） */
export const EN_KEY_SERIES_IDS: string[] = [
  "jepx-spot-system",
  "jepx-spot-tokyo",
  "jepx-spot-kyushu",
  "jepx-spread-top8-system",
  "balancing-price-monthly-primary",
  "balancing-price-monthly-primary-battery",
  "balancing-price-monthly-composite",
  "capacity-main-auction-price-national",
  "ltdc-awarded-total",
  "ltdc-awarded-battery",
  "fuel-lng-jp-cif",
  "fx-usdjpy-monthly-avg",
];

/**
 * 辞書から指定 id だけを残したグループの並びを返す（辞書の順を保ち、空のグループは落とす）。
 * 辞書にない id があれば投げる（ページのビルドを止めて気付けるように）。
 */
export function pickSeriesEnGroups(ids: readonly string[]): SeriesEnGroup[] {
  const want = new Set(ids);
  for (const id of want) {
    if (!SERIES_EN.has(id)) {
      throw new Error(`series-en: 辞書にない系列 id: ${id}`);
    }
  }
  return SERIES_EN_GROUPS.map((g) => ({
    ...g,
    series: g.series.filter((s) => want.has(s.id)),
  })).filter((g) => g.series.length > 0);
}

export const FREQUENCY_EN: Record<string, string> = {
  daily: "Daily",
  monthly: "Monthly",
  quarterly: "Quarterly",
  annual: "Annual",
};

/** 期間の端点の表示。月次・四半期は年月、4 月 1 日始まりの年次は年度（FY）、それ以外は日付。 */
export function formatPointEn(date: string, frequency: string): string {
  if (frequency === "monthly" || frequency === "quarterly") {
    return date.slice(0, 7);
  }
  if (frequency === "annual") {
    return date.slice(5, 10) === "04-01"
      ? `FY${date.slice(0, 4)}`
      : date.slice(0, 4);
  }
  return date.slice(0, 10);
}

/** catalog の backfill_start〜observation_cutoff を英語ページ用の期間に直す */
export function formatRangeEn(
  ind: Pick<Indicator, "frequency" | "backfill_start" | "observation_cutoff">,
): string {
  if (!ind.observation_cutoff) return "—";
  const end = formatPointEn(ind.observation_cutoff, ind.frequency);
  if (!ind.backfill_start) return `to ${end}`;
  return `${formatPointEn(ind.backfill_start, ind.frequency)} – ${end}`;
}

/**
 * 英語の用語集 /en/glossary のデータ（2026-12 英語対応 第 2 段階）。
 *
 * - 英語の用語は英訳表（JEPX・EPRX・OCCTO・資源エネルギー庁の英語の公式名）に合わせる。需給調整市場の商品名は
 *   EPRX の英語ページの表記（2026-12-28 に確認）。容量拠出金は公式の英語名が見当たらないので直訳。
 * - 説明は日本語の用語集（src/app/glossary/data.ts）と同じ内容の範囲で短く書く。
 *   すぐ古くなる数値（約定価格など）は書かない。
 * - jaSlug は日本語の用語集のエントリ（/glossary/<slug>）、related は英語名の辞書
 *   （series-en.ts）にある系列 id。どちらも series-en.test.ts が実在を確かめる。
 */

export interface GlossaryEnTerm {
  /** ページ内アンカー（/en/glossary#<slug>） */
  slug: string;
  term: string;
  /** 日本語の用語（日本語のページで出会う表記） */
  ja: string;
  definition: string;
  /** 日本語の用語集のエントリ（/glossary/<jaSlug>） */
  jaSlug?: string;
  /** 関連する系列（series-en.ts の id） */
  related?: string[];
}

export interface GlossaryEnSection {
  slug: string;
  title: string;
  terms: GlossaryEnTerm[];
}

export const GLOSSARY_EN_SECTIONS: GlossaryEnSection[] = [
  {
    slug: "wholesale",
    title: "Wholesale market (JEPX)",
    terms: [
      {
        slug: "jepx",
        term: "JEPX (Japan Electric Power Exchange)",
        ja: "日本卸電力取引所",
        definition:
          "Japan's wholesale power exchange. Its main market is the day-ahead (spot) market; it also runs intraday and forward trading and the auctions for non-fossil certificates.",
        jaSlug: "jepx-spot",
      },
      {
        slug: "day-ahead-market",
        term: "Day-ahead (spot) market",
        ja: "スポット市場（前日市場）",
        definition:
          "A single-price auction held every day for delivery on the next day, in 48 slots of 30 minutes. Results are published as a system price and nine area prices.",
        jaSlug: "jepx-spot",
        related: ["jepx-spot-system"],
      },
      {
        slug: "slot",
        term: "30-minute slot",
        ja: "コマ（30 分）",
        definition:
          "The unit of trading and settlement in Japan's power markets. A day has 48 slots.",
      },
      {
        slug: "system-price",
        term: "System price",
        ja: "システムプライス",
        definition:
          "The day-ahead clearing price calculated as if there were no transmission limits between areas. EIC Data's daily series is the simple average of the day's 48 slots.",
        related: ["jepx-spot-system"],
      },
      {
        slug: "area-price",
        term: "Area price",
        ja: "エリアプライス",
        definition:
          "The day-ahead clearing price in each of the nine areas, from Hokkaido to Kyushu (Okinawa, which is not connected to the mainland grid, has none). Area prices differ from the system price when the market splits.",
        jaSlug: "market-splitting",
        related: ["jepx-spot-tokyo", "jepx-spot-kyushu"],
      },
      {
        slug: "market-splitting",
        term: "Market splitting",
        ja: "市場分断",
        definition:
          "When flows between areas reach the capacity of an interconnection line, the day-ahead market splits at that boundary and each side clears at its own area price. Typical cases are Hokkaido in winter and Kyushu at midday when solar output is high.",
        jaSlug: "market-splitting",
      },
      {
        slug: "daily-spread",
        term: "Daily price spread",
        ja: "日内スプレッド",
        definition:
          "On EIC Data, the average of the day's 8 highest slots minus the average of the 8 lowest: a proxy for what one 4-hour charge/discharge cycle of a battery could capture, before losses and fees.",
        related: ["jepx-spread-top8-system"],
      },
    ],
  },
  {
    slug: "grid",
    title: "Grid and renewables",
    terms: [
      {
        slug: "tso",
        term: "General electricity transmission and distribution utilities (TSOs)",
        ja: "一般送配電事業者",
        definition:
          "The ten regulated grid companies, one for each area including Okinawa. They operate the transmission and distribution networks, keep supply and demand balanced, procure balancing capacity, and settle imbalances.",
      },
      {
        slug: "interconnection-line",
        term: "Interconnection line",
        ja: "連系線（地域間連系線）",
        definition:
          "A transmission link between two of the areas. Its capacity limits how much power can move between areas and is the cause of market splitting.",
        jaSlug: "transmission-line-constraint",
      },
      {
        slug: "output-curtailment",
        term: "Output curtailment",
        ja: "出力制御",
        definition:
          "An instruction to reduce output from renewables, mostly solar, when supply would exceed demand in an area and the surplus cannot be sent to other areas. It is most common around midday on sunny days in spring and during holidays, and began in Kyushu.",
        jaSlug: "curtailment",
      },
      {
        slug: "reserve-margin",
        term: "Reserve margin",
        ja: "予備率",
        definition:
          "Spare supply capacity relative to demand: (supply capacity − demand) ÷ demand. About 3% is treated as the minimum for stable operation. A forecast below 5% triggers a tight-supply advisory, and below 3% a warning.",
        jaSlug: "reserve-margin",
      },
      {
        slug: "grid-scale-battery",
        term: "Grid-scale battery storage",
        ja: "系統用蓄電池",
        definition:
          "Batteries connected directly to the grid rather than behind a customer's meter. In Japan they can earn revenue from JEPX price spreads, the balancing market, and the capacity market or the LTDA.",
        related: ["jepx-spread-top8-system", "balancing-price-monthly-primary-battery", "ltdc-awarded-battery"],
      },
      {
        slug: "pumped-hydro",
        term: "Pumped hydro",
        ja: "揚水（揚水発電）",
        definition:
          "Hydro storage that pumps water uphill when power is plentiful and generates when it is scarce. It is Japan's largest existing form of grid storage.",
        jaSlug: "pumped-hydro",
      },
    ],
  },
  {
    slug: "balancing",
    title: "Balancing market",
    terms: [
      {
        slug: "balancing-market",
        term: "Balancing market",
        ja: "需給調整市場",
        definition:
          "The nationwide market in which the TSOs procure balancing capacity (ΔkW) to control frequency and keep supply and demand in balance; EPRX calls it the supply and demand balancing market. It opened in April 2021 with tertiary balancing capacity 2; all products have been traded since FY2024.",
        jaSlug: "balancing-market",
        related: ["balancing-price-monthly-primary", "balancing-price-monthly-composite"],
      },
      {
        slug: "eprx",
        term: "EPRX (Electric Power Reserve Exchange)",
        ja: "電力需給調整力取引所",
        definition:
          "The organization, set up by nine of Japan's TSOs, that runs trading in the balancing market and publishes its results, including the annual and half-year summaries that EIC Data's balancing series are taken from.",
      },
      {
        slug: "delta-kw",
        term: "ΔkW (balancing capacity)",
        ja: "ΔkW（調整力）",
        definition:
          "Capacity kept available so that output can be raised or lowered on instruction; it is what the balancing market buys. Prices are quoted in JPY per ΔkW per 30-minute slot.",
      },
      {
        slug: "balancing-products",
        term: "Balancing products: FCR, S-FRR, FRR, RR, RR-FIT",
        ja: "一次調整力・二次調整力①・二次調整力②・三次調整力①・三次調整力②",
        definition:
          "The balancing market's products, from fastest to slowest response, as EPRX names them in English: primary balancing capacity (FCR, Frequency Containment Reserve), secondary balancing capacity 1 (S-FRR, Synchronized Frequency Restoration Reserve), secondary balancing capacity 2 (FRR, Frequency Restoration Reserve), tertiary balancing capacity 1 (RR, Replacement Reserve), and tertiary balancing capacity 2 (RR-FIT), which covers forecast errors of FIT solar and wind.",
        jaSlug: "freq-control",
        related: ["balancing-price-monthly-primary", "balancing-price-monthly-tertiary-2"],
      },
      {
        slug: "composite-product",
        term: "Composite product",
        ja: "複合商品（複合市場商品）",
        definition:
          "A product in which one offer can cover several products at once (primary, secondary 1, secondary 2, and tertiary 1 balancing capacity). From FY2026, EPRX's reports call it the composite market product.",
        related: ["balancing-price-monthly-composite"],
      },
      {
        slug: "shortage-rate",
        term: "Shortage rate",
        ja: "不足率",
        definition:
          "In EPRX's summaries, the share of the procurement target left unfilled: procurement shortfall ÷ target volume. The definition changed in FY2024, so figures are comparable only from FY2024 onward.",
      },
      {
        slug: "imbalance",
        term: "Imbalance settlement",
        ja: "インバランス（料金）",
        definition:
          "Settlement with the TSO of the difference between a market participant's planned and actual generation or demand in each 30-minute slot. The price is based on the cost of the balancing energy used in that slot, with an adjustment that raises it when supply is tight.",
        jaSlug: "imbalance",
      },
    ],
  },
  {
    slug: "capacity",
    title: "Capacity market and LTDA",
    terms: [
      {
        slug: "kw-kwh-delta-kw",
        term: "kWh, kW and ΔkW value",
        ja: "kWh 価値・kW 価値・ΔkW 価値",
        definition:
          "Japan's market design separates three kinds of value: energy (kWh, traded on JEPX), capacity that can supply at peak (kW, traded in the capacity market), and flexibility to adjust output quickly (ΔkW, traded in the balancing market).",
        jaSlug: "kw-value",
      },
      {
        slug: "capacity-market",
        term: "Capacity market",
        ja: "容量市場",
        definition:
          "A market run by OCCTO that secures supply capacity (kW) four years ahead of delivery through an annual main auction. The first delivery year was FY2024.",
        jaSlug: "capacity-market",
        related: ["capacity-main-auction-price-national"],
      },
      {
        slug: "main-auction",
        term: "Main auction",
        ja: "メインオークション",
        definition:
          "The capacity market's annual auction, held four years before the delivery year, which sets a price for each area. An incremental auction can be held about one year before delivery if more capacity is needed.",
        jaSlug: "main-auction",
        related: ["capacity-main-auction-price-national", "capacity-main-auction-volume-total"],
      },
      {
        slug: "capacity-contribution",
        term: "Capacity contribution",
        ja: "容量拠出金",
        definition:
          "The payment that retailers and TSOs make to OCCTO for the capacity secured in the capacity market. Retailers pass it on to customers through electricity rates. The English name is EIC Data's own translation.",
        jaSlug: "capacity-payment",
      },
      {
        slug: "ltda",
        term: "Long-Term Decarbonized Capacity Auction (LTDA)",
        ja: "長期脱炭素電源オークション",
        definition:
          "An OCCTO auction, first held in FY2023, that gives new investment in decarbonized resources (such as battery storage, pumped hydro, and nuclear) and, as a transitional measure, new LNG-fired plants a fixed capacity payment, in principle for 20 years. Winners return about 90% of their earnings from other markets.",
        related: ["ltdc-awarded-total", "ltdc-awarded-battery", "ltdc-weighted-avg-annual-price-decarbon"],
      },
      {
        slug: "occto",
        term: "OCCTO",
        ja: "電力広域的運営推進機関",
        definition:
          "The Organization for Cross-regional Coordination of Transmission Operators, Japan, established in April 2015. It coordinates supply and demand across areas, sets the rules for interconnection lines, and runs the capacity market and the LTDA.",
        jaSlug: "occto",
      },
    ],
  },
  {
    slug: "policy",
    title: "Certificates, support schemes, and other terms",
    terms: [
      {
        slug: "non-fossil-certificates",
        term: "Non-fossil certificates",
        ja: "非化石証書",
        definition:
          "Certificates for the non-fossil value of electricity from renewables or nuclear, traded separately from the power itself in JEPX auctions held four times a year. FIT certificates come from FIT-supported power and can be bought by end users; non-FIT certificates are sold with or without a renewable designation.",
        jaSlug: "nonfossil-certificate",
        related: ["nonfossil-cert-fit-price", "nonfossil-cert-nonfit-re-price"],
      },
      {
        slug: "fit-fip",
        term: "FIT and FIP",
        ja: "固定価格買取制度（FIT）・フィードインプレミアム（FIP）",
        definition:
          "Japan's support schemes for renewables. Under FIT, power is bought at a fixed price for 10 to 20 years; under FIP, generators sell at market prices and receive a premium. Costs are recovered from consumers through a surcharge.",
        jaSlug: "fit",
      },
      {
        slug: "fuel-cost-adjustment",
        term: "Fuel cost adjustment",
        ja: "燃料費調整制度",
        definition:
          "The mechanism that passes changes in the import prices of LNG, coal, and oil through to retail electricity rates, with a lag of several months.",
        jaSlug: "fuel-adj",
        related: ["fuel-lng-jp-cif"],
      },
      {
        slug: "fiscal-year",
        term: "Fiscal year (FY)",
        ja: "年度",
        definition:
          "Japan's fiscal year runs from April to March: FY2025 is April 2025–March 2026. Capacity market, balancing market, and LTDA data are usually organized by fiscal year.",
      },
    ],
  },
];

/** すべての用語（セクション順） */
export const GLOSSARY_EN_TERMS: GlossaryEnTerm[] = GLOSSARY_EN_SECTIONS.flatMap(
  (s) => s.terms,
);

/**
 * GET /download/all — 全 catalog 系列の CSV 一括 DL (ZIP 圧縮)
 *
 * Phase C Day 3 (2026-05-12) で実装。研究者・トレーディング会社が
 * 1 リクエストで全系列の CSV + メタデータ + README + LICENSE を取得可能。
 *
 * ZIP 構成:
 *   eic-data-all-<YYYY-MM-DD>.zip（日付は catalog の generated_at）
 *     ├── README.md           (使い方 + ライセンスの範囲 + 引用方法)
 *     ├── LICENSE.txt          (ライセンスの範囲: 当センターの編集物は CC BY 4.0、各系列は license 欄の規約)
 *     ├── catalog.json         (全件メタデータ。schema の版は catalog の schema 欄)
 *     ├── manifest.csv         (id,name,domain,frequency,unit,source_name,source_url,license,observation_cutoff の一覧表)
 *     ├── errors.json          (取得に失敗した系列があるときだけ)
 *     └── csv/
 *         ├── <id>.csv         (pipeline の data/processed の CSV そのまま。列は date,indicator_id,region,value,source_url)
 *         └── ... (取得に成功した系列のみ)
 *
 * Cache: ISR。再生成の間隔は 1 時間（build の出力の Revalidate は 1h）。このファイルの revalidate は 86400 だが、
 * fetchCatalog（src/lib/catalog.ts）の fetch が revalidate: 3600 で、ルート全体には短いほうが効く。
 * 各 CSV の fetch のキャッシュは 86400 のまま。初回生成のみ重い (全系列を並列 fetch)
 *
 * 2026-12: README・LICENSE の記述を実物に合わせた（CSV の列は 5 列。データ系列は一律 CC BY 4.0 ではなく、
 * 方法論 §9 のとおり各系列の license 欄の規約に従う）。
 */

import JSZip from "jszip";
import { fetchCatalog, type Indicator } from "@/lib/catalog";
import { fetchWithRetry } from "@/lib/fetch-retry";
import { idToDirectory } from "@/lib/series";

export const revalidate = 86400;
export const dynamic = "force-static";

const SERIES_BASE =
  "https://raw.githubusercontent.com/kenjieda-eng/eic-data-pipeline/main/data/processed";

const RAW_BASE =
  "https://raw.githubusercontent.com/kenjieda-eng/eic-data-pipeline/main";

function escapeCsv(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function buildManifest(indicators: Indicator[]): string {
  const header = [
    "id",
    "name",
    "domain",
    "frequency",
    "unit",
    "source_name",
    "source_url",
    "license",
    "observation_cutoff",
  ].join(",");
  const rows = indicators.map((i) =>
    [
      i.id,
      i.name,
      i.domain,
      i.frequency,
      i.unit,
      i.source_name,
      i.source_url,
      i.license,
      i.observation_cutoff,
    ]
      .map((v) => escapeCsv(String(v ?? "")))
      .join(","),
  );
  return [header, ...rows].join("\n");
}

function buildReadme(catalog: { indicator_count: number; generated_at: string; schema: string }): string {
  return `# EIC Data — All Series Bundle

毎朝自動更新（予定は 8:17 JST）の catalog メタデータ + 全 ${catalog.indicator_count} 系列の CSV を 1 ZIP にまとめたバンドルです。

## 含まれるファイル

- \`catalog.json\` — ${catalog.schema} schema 準拠の全件メタデータ (${catalog.indicator_count} 系列)
- \`manifest.csv\` — 系列一覧表 (id / name / domain / frequency / unit / source_name / source_url / license / observation_cutoff)
- \`csv/<id>.csv\` — 各系列の時系列。列は date, indicator_id, region, value, source_url（UTF-8、ヘッダ行 1 行）
- \`LICENSE.txt\` — ライセンスの範囲（下の「ライセンス」と同じ内容）
- \`errors.json\` — 取得に失敗した系列があるときだけ入ります

## 使い方 (curl 例)

\`\`\`bash
# 1 リクエストで全 ${catalog.indicator_count} 系列をダウンロード
curl -L -o eic-data-all.zip https://data.eic-jp.org/download/all
unzip eic-data-all.zip -d eic-data
\`\`\`

## メタデータ

- generated_at: ${catalog.generated_at}
- schema: ${catalog.schema}
- 一次出典: 各系列の \`source_url\` を参照
- 引用形式: BibTeX / Chicago 17 / APA 7 の 3 形式を <https://data.eic-jp.org/catalog/<id>> で 1 クリックコピー可能

## ライセンス

- CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) が適用されるのは、一般社団法人エネルギー情報センターが作成した編集物（この README、catalog.json・manifest.csv のメタデータ）です。
- 各系列のデータ（csv/）は、一律に CC BY 4.0 ではありません。catalog.json・manifest.csv の \`license\` 欄の規約に従います。提供元の独自規約（eprx-terms / occto-terms / jepx-terms / jma-terms / meti-terms / boj-terms など）の系列は、その規約に従ってください。規約の要点は catalog.json の \`license_url\`・\`license_notice\` 欄と <https://data.eic-jp.org/methodology#methodology-sec-9> にあります。
- 引用時は EIC Data と、各系列の \`source_name\`（一次出典）を併記してください。

## 自動更新

毎朝（予定は 8:17 JST）eic-data-pipeline (GitHub Actions) で自動更新、ZIP は定期的に再生成。
朝刊サマリーは <https://data.eic-jp.org/today> で 5 系列横断の解説付きで公開中。
`;
}

const LICENSE_TXT = `EIC Data — Energy Information Center Data Platform
Copyright (c) 2026 一般社団法人エネルギー情報センター (Energy Information Center)

Scope of licenses in this bundle

1. Editorial works by the Energy Information Center (README.md and the
   metadata in catalog.json and manifest.csv) are licensed under a Creative
   Commons Attribution 4.0 International License (CC BY 4.0).
   To view a copy of this license, visit https://creativecommons.org/licenses/by/4.0/

2. The data series in csv/ are NOT uniformly licensed under CC BY 4.0.
   Each series follows the license in its \`license\` field (catalog.json,
   manifest.csv); see \`license_url\` and \`license_notice\` in catalog.json.
   Series under a provider's own terms (e.g. eprx-terms, occto-terms,
   jepx-terms, jma-terms, meti-terms, boj-terms) must be used in accordance
   with those terms. Details (in Japanese):
   https://data.eic-jp.org/methodology#methodology-sec-9

Suggested citation:
  EIC Data (一般社団法人エネルギー情報センター). 2026. "EIC Data Indicator Bundle."
  Accessed YYYY-MM-DD. https://data.eic-jp.org/

Always cite the original primary source (source_name, source_url) in addition to EIC Data.
`;

async function fetchCsvOrNull(ind: Indicator): Promise<string | null> {
  try {
    const url = ind.csv_path
      ? `${RAW_BASE}/${ind.csv_path}`
      : `${SERIES_BASE}/${idToDirectory(ind.id)}/${ind.id}.csv`;
    const res = await fetchWithRetry(url, { next: { revalidate: 86400 } });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

export async function GET() {
  const catalog = await fetchCatalog();
  const zip = new JSZip();

  zip.file("README.md", buildReadme(catalog));
  zip.file("LICENSE.txt", LICENSE_TXT);
  zip.file("catalog.json", JSON.stringify(catalog, null, 2));
  zip.file("manifest.csv", buildManifest(catalog.indicators));

  const csvFolder = zip.folder("csv")!;
  const errors: { id: string; reason: string }[] = [];

  // 並列フェッチ（全系列を同時に取得）
  const fetchTasks = catalog.indicators.map(async (ind) => {
    const csv = await fetchCsvOrNull(ind);
    if (csv === null) {
      errors.push({ id: ind.id, reason: "fetch failed or not yet available" });
      return;
    }
    csvFolder.file(`${ind.id}.csv`, csv);
  });
  await Promise.all(fetchTasks);

  if (errors.length > 0) {
    zip.file(
      "errors.json",
      JSON.stringify(
        { generated_at: new Date().toISOString(), errors },
        null,
        2,
      ),
    );
  }

  const buffer = await zip.generateAsync({
    type: "arraybuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  return new Response(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="eic-data-all-${catalog.generated_at.slice(0, 10)}.zip"`,
      "Content-Length": String(buffer.byteLength),
      "Cache-Control":
        "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

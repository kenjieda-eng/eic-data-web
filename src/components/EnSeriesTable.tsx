import Link from "next/link";
import type { Indicator } from "@/lib/catalog";
import {
  FREQUENCY_EN,
  formatRangeEn,
  type SeriesEnGroup,
} from "@/lib/series-en";

const LINK_CLASS = "text-sky-700 underline hover:text-sky-800";

/**
 * 英語ページ（/en・/en/catalog）の系列表（2026-12 英語対応 第 2 段階）。
 * 辞書（series-en.ts）のグループごとに、英語名（/catalog/<id> へのリンク）・日本語の系列名・ID・
 * 単位・頻度・データの期間（catalog の backfill_start〜observation_cutoff）を出す。
 * withAnchors: グループ見出しに id（= group.slug）を付ける（/en/catalog#<slug> 用）。
 */
export default function EnSeriesTable({
  groups,
  indicators,
  withAnchors = false,
}: {
  groups: SeriesEnGroup[];
  indicators: ReadonlyMap<string, Indicator>;
  withAnchors?: boolean;
}) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm leading-6">
        <thead>
          <tr className="border-b border-slate-300 text-left text-slate-600">
            <th scope="col" className="py-2 pr-4 font-semibold">
              Series
            </th>
            <th scope="col" className="py-2 pr-4 font-semibold">
              Unit
            </th>
            <th scope="col" className="py-2 pr-4 font-semibold">
              Frequency
            </th>
            <th scope="col" className="py-2 font-semibold">
              Data range
            </th>
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.slug}>
            <tr>
              <th
                id={withAnchors ? g.slug : undefined}
                scope="rowgroup"
                colSpan={4}
                className="scroll-mt-4 pt-5 pb-1 text-left font-semibold text-ink"
              >
                {/* 表は横にスクロールする（min-w 640px）ので、見出しと注記は画面の幅で折り返し、
                    スクロールしても左に留まるようにする（スマホで注記を読み切れなかったため。2026-12-28） */}
                <span className="sticky left-0 block max-w-[calc(100vw-3rem)] md:max-w-none">
                  {g.title}
                  {g.note && (
                    <span className="mt-0.5 block text-xs font-normal leading-5 text-slate-600">
                      {g.note}
                    </span>
                  )}
                </span>
              </th>
            </tr>
            {g.series.map((s) => {
              const ind = indicators.get(s.id);
              return (
                <tr key={s.id} className="border-t border-slate-200 align-top">
                  <td className="py-2 pr-4">
                    <Link href={`/catalog/${s.id}`} className={LINK_CLASS}>
                      {s.name}
                    </Link>
                    {ind?.name && (
                      <span lang="ja" className="block text-xs text-slate-500">
                        {ind.name}
                      </span>
                    )}
                    <code className="block font-mono text-xs text-slate-500">
                      {s.id}
                    </code>
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">{s.unit}</td>
                  <td className="py-2 pr-4">
                    {ind ? (FREQUENCY_EN[ind.frequency] ?? ind.frequency) : "—"}
                  </td>
                  <td className="py-2 whitespace-nowrap tabular-nums">
                    {ind ? formatRangeEn(ind) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}

import { describe, expect, it } from "vitest";
import { GLOSSARY_TERMS } from "../app/glossary/data";
import { GLOSSARY_EN_SECTIONS, GLOSSARY_EN_TERMS } from "./glossary-en";
import {
  EN_KEY_SERIES_IDS,
  SERIES_EN,
  SERIES_EN_GROUPS,
  formatPointEn,
  formatRangeEn,
  pickSeriesEnGroups,
  seriesEnLabel,
} from "./series-en";

// 英語ページ用の辞書（series-en.ts・glossary-en.ts）の番人（2026-12 英語対応 第 2 段階）。
// 系列 id が catalog に実在するかは catalog-ids.test.ts が見る。

/** かな・漢字（英語の欄に日本語が混ざっていないか） */
const JAPANESE = /[\u3040-\u30ff\u3400-\u9fff\uff01-\uff60]/;

describe("SERIES_EN_GROUPS", () => {
  const all = SERIES_EN_GROUPS.flatMap((g) => g.series);

  it("has about 50 series, each id once", () => {
    expect(all.length).toBeGreaterThanOrEqual(45);
    expect(all.length).toBeLessThanOrEqual(60);
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
    expect(SERIES_EN.size).toBe(all.length);
  });

  it("has unique group slugs and no empty groups", () => {
    const slugs = SERIES_EN_GROUPS.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const g of SERIES_EN_GROUPS) expect(g.series.length, g.slug).toBeGreaterThan(0);
  });

  it("keeps Japanese and the ¥ sign out of names, units, titles and notes", () => {
    for (const g of SERIES_EN_GROUPS) {
      expect(`${g.title} ${g.short} ${g.note ?? ""}`, g.slug).not.toMatch(JAPANESE);
      for (const s of g.series) {
        expect(`${s.name} ${s.unit}`, s.id).not.toMatch(JAPANESE);
        expect(s.unit, s.id).not.toContain("¥");
      }
    }
  });

  it("covers all nine JEPX areas for prices and spreads", () => {
    const areas = ["hokkaido", "tohoku", "tokyo", "chubu", "hokuriku", "kansai", "chugoku", "shikoku", "kyushu"];
    for (const a of areas) {
      expect(SERIES_EN.has(`jepx-spot-${a}`), a).toBe(true);
      expect(SERIES_EN.has(`jepx-spread-top8-${a}`), a).toBe(true);
    }
  });
});

describe("EN_KEY_SERIES_IDS / pickSeriesEnGroups", () => {
  it("lists 12 key series that are all in the dictionary", () => {
    expect(EN_KEY_SERIES_IDS).toHaveLength(12);
    for (const id of EN_KEY_SERIES_IDS) expect(SERIES_EN.has(id), id).toBe(true);
  });

  it("keeps dictionary order and drops empty groups", () => {
    const groups = pickSeriesEnGroups(["fuel-lng-jp-cif", "jepx-spot-tokyo", "jepx-spot-system"]);
    expect(groups.map((g) => g.slug)).toEqual(["jepx-prices", "fuel"]);
    expect(groups[0].series.map((s) => s.id)).toEqual(["jepx-spot-system", "jepx-spot-tokyo"]);
  });

  it("throws on ids missing from the dictionary", () => {
    expect(() => pickSeriesEnGroups(["this-series-does-not-exist"])).toThrow();
  });

  it("labels a series with its group's short name", () => {
    expect(seriesEnLabel("ltdc-awarded-battery")).toBe("LTDA: Awarded capacity, battery storage");
    expect(seriesEnLabel("this-series-does-not-exist")).toBeUndefined();
  });
});

describe("formatPointEn / formatRangeEn", () => {
  it("formats by frequency", () => {
    expect(formatPointEn("2026-12-28", "daily")).toBe("2026-12-28");
    expect(formatPointEn("2026-09-01", "monthly")).toBe("2026-09");
    expect(formatPointEn("2016-04", "monthly")).toBe("2016-04");
    expect(formatPointEn("2026-11-30", "quarterly")).toBe("2026-11");
    expect(formatPointEn("2029-04-01", "annual")).toBe("FY2029");
    expect(formatPointEn("2025-01-01", "annual")).toBe("2025");
  });

  it("builds a range from backfill_start to observation_cutoff", () => {
    expect(
      formatRangeEn({ frequency: "annual", backfill_start: "2024-04-01", observation_cutoff: "2029-04-01" }),
    ).toBe("FY2024 – FY2029");
    expect(formatRangeEn({ frequency: "daily", observation_cutoff: "2026-12-28" })).toBe("to 2026-12-28");
    expect(formatRangeEn({ frequency: "daily", observation_cutoff: "" })).toBe("—");
  });
});

describe("GLOSSARY_EN_SECTIONS", () => {
  it("has unique slugs across sections and terms", () => {
    const slugs = [...GLOSSARY_EN_SECTIONS.map((s) => s.slug), ...GLOSSARY_EN_TERMS.map((t) => t.slug)];
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("has a Japanese term for every entry and no Japanese in the English fields", () => {
    for (const t of GLOSSARY_EN_TERMS) {
      expect(t.ja, t.slug).toMatch(JAPANESE);
      expect(`${t.term} ${t.definition}`, t.slug).not.toMatch(JAPANESE);
      expect(t.definition.length, t.slug).toBeGreaterThan(40);
    }
    for (const s of GLOSSARY_EN_SECTIONS) expect(s.title, s.slug).not.toMatch(JAPANESE);
  });

  it("links only to existing Japanese glossary entries and dictionary series", () => {
    const jaSlugs = new Set(GLOSSARY_TERMS.map((t) => t.slug));
    for (const t of GLOSSARY_EN_TERMS) {
      if (t.jaSlug) expect(jaSlugs.has(t.jaSlug), `${t.slug} → ${t.jaSlug}`).toBe(true);
      for (const id of t.related ?? []) expect(SERIES_EN.has(id), `${t.slug} → ${id}`).toBe(true);
    }
  });
});

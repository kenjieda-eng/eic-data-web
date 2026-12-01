import { describe, expect, test } from "vitest";
import { INSIGHTS } from "./insights";

// 2026-12-01: JSON-LD の datePublished は published（最初に公開した日）、dateModified は updated。
// 以前は両方 updated で、書き直すたびに公開日が後ろへずれていた。
describe("INSIGHTS の published", () => {
  test("すべての Insight に YYYY-MM-DD の published がある", () => {
    for (const i of INSIGHTS) {
      expect(i.published, i.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  test("published は updated より後にならない", () => {
    for (const i of INSIGHTS) {
      expect((i.published ?? "") <= i.updated, `${i.slug}: ${i.published} > ${i.updated}`).toBe(true);
    }
  });
});

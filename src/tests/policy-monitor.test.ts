import { describe, expect, it } from "vitest";
import { detectMeaningfulTextChange, normalizeGovernmentPageText } from "@/lib/policy-monitor";

describe("Government Policy Change Detection", () => {
  it("strips header, nav, footer, and scripts to prevent cosmetic false positives", () => {
    const htmlA = `<html><body><header>Nav 1</header><main><h1>Subclass 482</h1><p>Minimum 1 year experience required.</p></main><footer>Updated 12 Dec 2026</footer></body></html>`;
    const htmlB = `<html><body><header>Nav 2 Updated Banner</header><main><h1>Subclass 482</h1><p>Minimum 1 year experience required.</p></main><footer>Updated 14 Dec 2026</footer></body></html>`;

    const normA = normalizeGovernmentPageText(htmlA);
    const normB = normalizeGovernmentPageText(htmlB);
    expect(normA).toBe(normB);
    expect(detectMeaningfulTextChange(normA, normB).changed).toBe(false);
  });

  it("detects meaningful substantive rule changes", () => {
    const prev = "Core Skills stream requires eligible occupation on CSOL and minimum 1 year experience.";
    const curr = "Core Skills stream updated: new occupation list instrument commenced and salary threshold indexed.";
    const diff = detectMeaningfulTextChange(prev, curr);
    expect(diff.changed).toBe(true);
    expect(diff.changeRatio).toBeGreaterThan(0.1);
  });
});

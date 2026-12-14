import { describe, expect, it } from "vitest";
import { ArticleEnrichmentSchema, cosineSimilarity, PolicyDiffSchema } from "@/lib/gemini";

describe("Gemini AI Structured Schema Validation & Semantic Similarity", () => {
  it("validates structured article enrichment JSON payloads", () => {
    const valid = ArticleEnrichmentSchema.safeParse({
      shortSummary: "Home Affairs published updated Skills in Demand guidance.",
      detailedSummary: "The Department of Home Affairs released official guidance for Subclass 482 sponsors.",
      keyTakeaways: ["Verify CSOL eligibility", "Confirm current income threshold"],
      primaryCategorySlug: "migration-intelligence",
      isMigrationRelated: true,
      importanceLevel: "high",
      affectedVisas: ["482"],
      affectedOccupations: ["Software Engineer"],
      relevantStates: ["NSW"],
    });
    expect(valid.success).toBe(true);
  });

  it("rejects malformed policy diff payloads", () => {
    const invalid = PolicyDiffSchema.safeParse({
      isMeaningfulPolicyChange: true,
      legalStatus: "guaranteed_pr_law", // invalid enum
    });
    expect(invalid.success).toBe(false);
  });

  it("computes cosine similarity accurately for semantic search", () => {
    expect(cosineSimilarity([1, 0, 0], [1, 0, 0])).toBeCloseTo(1, 5);
    expect(cosineSimilarity([1, 0, 0], [0, 1, 0])).toBeCloseTo(0, 5);
  });
});

import { describe, expect, it } from "vitest";
import { classifyArticleDeterministically, parseRssOrAtomXml } from "@/lib/ingestion";

describe("News Ingestion Parser & Classification", () => {
  it("parses valid RSS 2.0 XML feeds cleanly", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0">
        <channel>
          <title>ABC News</title>
          <item>
            <title>Home Affairs updates Subclass 482 rules for NSW and Victoria employers</title>
            <link>https://www.abc.net.au/news/2026-12-14/migration-update/12345</link>
            <description><![CDATA[<p>Details of Skills in Demand visa updates affecting employers.</p>]]></description>
            <pubDate>Mon, 14 Dec 2026 02:00:00 GMT</pubDate>
          </item>
        </channel>
      </rss>`;

    const items = parseRssOrAtomXml(xml);
    expect(items).toHaveLength(1);
    expect(items[0].title).toContain("Subclass 482");
    expect(items[0].excerpt).not.toContain("<p>");
  });

  it("extracts visa subclasses, states, and migration priority deterministically", () => {
    const classified = classifyArticleDeterministically(
      "NSW announces new Subclass 190 and Subclass 491 invitation round details",
      "Department of Home Affairs confirms SkillSelect allocation updates for New South Wales and Victoria.",
      "breaking-news"
    );

    expect(classified.isMigrationRelated).toBe(true);
    expect(classified.primaryCategorySlug).toBe("migration-intelligence");
    expect(classified.affectedVisas).toEqual(expect.arrayContaining(["190", "491"]));
    expect(classified.relevantStates).toEqual(expect.arrayContaining(["NSW", "VIC"]));
  });

  it("categorises RBA economic announcements correctly", () => {
    const classified = classifyArticleDeterministically(
      "Reserve Bank of Australia holds cash rate steady amid inflation review",
      "RBA Board statement on monetary policy and CPI trends.",
      "breaking-news"
    );
    expect(classified.isMigrationRelated).toBe(false);
    expect(classified.primaryCategorySlug).toBe("economy");
    expect(classified.importanceLevel).toBe("high");
  });
});

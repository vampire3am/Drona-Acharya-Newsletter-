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

  it("selects the highest-resolution landscape Guardian image (700px) instead of 140px thumbnail", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
        <channel>
          <title>Guardian Australia</title>
          <item>
            <title>Australian federal budget highlights</title>
            <link>https://www.theguardian.com/australia-news/2026/dec/14/budget</link>
            <description>Key updates from Canberra.</description>
            <pubDate>Mon, 14 Dec 2026 02:00:00 GMT</pubDate>
            <media:content width="140" url="https://i.guim.co.uk/img/media/abc/0_0_5000_3000/master/5000.jpg?width=140&amp;quality=85&amp;s=small" />
            <media:content width="460" url="https://i.guim.co.uk/img/media/abc/0_0_5000_3000/master/5000.jpg?width=460&amp;quality=85&amp;s=med" />
            <media:content width="700" url="https://i.guim.co.uk/img/media/abc/0_0_5000_3000/master/5000.jpg?width=700&amp;quality=85&amp;s=large" />
          </item>
        </channel>
      </rss>`;

    const items = parseRssOrAtomXml(xml);
    expect(items).toHaveLength(1);
    expect(items[0].imageUrl).toContain("width=700");
    expect(items[0].imageUrl).not.toContain("width=140");
  });

  it("extracts ABC News HD 16:9 image from nested media:group", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
        <channel>
          <title>ABC News</title>
          <item>
            <title>Sydney transport update</title>
            <link>https://www.abc.net.au/news/2026-12-14/sydney-transport/999</link>
            <description>Commuter updates across NSW.</description>
            <pubDate>Mon, 14 Dec 2026 03:00:00 GMT</pubDate>
            <media:group>
              <media:content url="https://live-production.wcms.abc-cdn.net.au/img-square?impolicy=wcms_crop_resize&amp;cropH=500&amp;cropW=500&amp;width=500" medium="image" type="image/jpeg" width="500" height="500" />
              <media:content url="https://live-production.wcms.abc-cdn.net.au/img-hd?impolicy=wcms_crop_resize&amp;cropH=485&amp;cropW=862&amp;width=862" medium="image" type="image/jpeg" width="862" height="485" />
            </media:group>
          </item>
        </channel>
      </rss>`;

    const items = parseRssOrAtomXml(xml);
    expect(items).toHaveLength(1);
    expect(items[0].imageUrl).toContain("img-hd");
  });
});

import { loadLocalEnvFile } from "./load-env";
loadLocalEnvFile();

import { getDb, schema } from "./index";
import {
  ALL_NAV_MODULES,
  DEFAULT_BRANDING_SETTINGS,
  OFFICIAL_LEGISLATION_CATALOG,
  OFFICIAL_OCCUPATION_CATALOG,
  OFFICIAL_SOURCE_REGISTRY,
  OFFICIAL_STATE_PROGRAMS,
  OFFICIAL_VISA_CATALOG,
  SKILLS_AUTHORITIES,
} from "../lib/catalog";
import { eq } from "drizzle-orm";

const ROLES_SEED = [
  { slug: "super_admin", name: "Super Administrator", description: "Full system, security, branding, and database control.", rank: 100 },
  { slug: "admin", name: "Administrator", description: "Manage sources, users, policies, AI models, and operations.", rank: 80 },
  { slug: "editor", name: "Editor", description: "Review articles, approve policy interpretations, manage reports.", rank: 60 },
  { slug: "migration_professional", name: "Migration Professional", description: "Access professional workspace, watchlists, policy diffs, and team notes.", rank: 40 },
  { slug: "research_analyst", name: "Research Analyst", description: "Run deep AI research, reports, and data comparisons.", rank: 30 },
  { slug: "registered_user", name: "Registered User", description: "Personalised feed, bookmarks, alerts, and AI research assistant.", rank: 20 },
  { slug: "guest", name: "Guest", description: "Public read-only access to news and official migration references.", rank: 10 },
];

export async function seedDatabase() {
  const db = getDb();
  if (!db) {
    console.log("DATABASE_URL is not configured. Skipping PostgreSQL seed (runtime local store will auto-seed).");
    return;
  }

  console.log("Seeding Neon PostgreSQL database for Samir's Newsletter...");

  // 1. Roles
  for (const role of ROLES_SEED) {
    await db
      .insert(schema.roles)
      .values(role)
      .onConflictDoNothing({ target: schema.roles.slug });
  }

  // 2. Categories & Subcategories
  for (const mod of ALL_NAV_MODULES) {
    const [inserted] = await db
      .insert(schema.categories)
      .values({
        slug: mod.slug,
        name: mod.name,
        group: mod.group,
        icon: mod.icon,
        sortOrder: mod.id,
        isPriority: Boolean(mod.isPriority),
      })
      .onConflictDoNothing({ target: schema.categories.slug })
      .returning();

    const categoryRow =
      inserted ?? (await db.query.categories.findFirst({ where: eq(schema.categories.slug, mod.slug) }));

    if (categoryRow && mod.subcategories?.length) {
      for (let i = 0; i < mod.subcategories.length; i++) {
        const sub = mod.subcategories[i];
        await db
          .insert(schema.subcategories)
          .values({
            categoryId: categoryRow.id,
            slug: sub.slug,
            name: sub.name,
            sortOrder: i + 1,
          })
          .onConflictDoNothing();
      }
    }
  }

  // 3. Official Sources & Feeds
  for (const src of OFFICIAL_SOURCE_REGISTRY) {
    const [inserted] = await db
      .insert(schema.sources)
      .values({
        slug: src.slug,
        name: src.name,
        domain: src.domain,
        baseUrl: src.baseUrl,
        sourceType: src.sourceType,
        reliabilityTier: src.reliabilityTier,
        isOfficial: src.isOfficial,
        isEnabled: src.isEnabled,
        accessNotes: src.accessNotes,
        pollingIntervalMinutes: src.pollingIntervalMinutes,
      })
      .onConflictDoNothing({ target: schema.sources.slug })
      .returning();

    const sourceRow =
      inserted ?? (await db.query.sources.findFirst({ where: eq(schema.sources.slug, src.slug) }));

    if (sourceRow) {
      for (const feed of src.feeds) {
        await db
          .insert(schema.sourceFeeds)
          .values({
            sourceId: sourceRow.id,
            name: feed.name,
            feedUrl: feed.feedUrl,
            method: feed.method,
            defaultCategorySlug: feed.defaultCategorySlug,
            tier: feed.tier,
            isEnabled: feed.isEnabled,
          })
          .onConflictDoNothing({ target: schema.sourceFeeds.feedUrl });
      }
    }
  }

  // 4. Visas
  for (const visa of OFFICIAL_VISA_CATALOG) {
    await db
      .insert(schema.visaSubclasses)
      .values(visa)
      .onConflictDoNothing({ target: schema.visaSubclasses.subclass });
  }

  // 5. State Nomination Programs
  for (const state of OFFICIAL_STATE_PROGRAMS) {
    await db
      .insert(schema.stateNominationPrograms)
      .values(state)
      .onConflictDoNothing({ target: schema.stateNominationPrograms.stateCode });
  }

  // 6. Skills Authorities & Occupations
  for (const auth of SKILLS_AUTHORITIES) {
    await db
      .insert(schema.skillsAssessmentAuthorities)
      .values(auth)
      .onConflictDoNothing({ target: schema.skillsAssessmentAuthorities.code });
  }

  for (const occ of OFFICIAL_OCCUPATION_CATALOG) {
    await db
      .insert(schema.occupations)
      .values(occ)
      .onConflictDoNothing();
  }

  // 7. Legislation
  for (const leg of OFFICIAL_LEGISLATION_CATALOG) {
    await db
      .insert(schema.legislation)
      .values(leg)
      .onConflictDoNothing({ target: schema.legislation.registerId });
  }

  // 8. Default Application Settings (Samir's Newsletter branding)
  await db
    .insert(schema.applicationSettings)
    .values({
      key: "branding_and_ai",
      value: DEFAULT_BRANDING_SETTINGS,
      description: "Configurable branding, logo, colours, AI model, and homepage layout settings.",
    })
    .onConflictDoNothing({ target: schema.applicationSettings.key });

  console.log("Database seed completed successfully.");
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed error:", err);
      process.exit(1);
    });
}

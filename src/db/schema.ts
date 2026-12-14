import {
  pgTable,
  text,
  varchar,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
  uniqueIndex,
  uuid,
  vector,
  real,
} from "drizzle-orm/pg-core";

// ============================================================================
// 1. IDENTITY, AUTHENTICATION & RBAC
// ============================================================================

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    passwordHash: text("password_hash"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    image: text("image"),
    mfaEnabled: boolean("mfa_enabled").default(false).notNull(),
    mfaSecret: text("mfa_secret"),
    isActive: boolean("is_active").default(true).notNull(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)]
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 64 }).notNull(),
    providerAccountId: varchar("provider_account_id", { length: 255 }).notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    expiresAt: integer("expires_at"),
    tokenType: varchar("token_type", { length: 64 }),
    scope: text("scope"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("accounts_provider_idx").on(t.provider, t.providerAccountId)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 128 }).notNull(),
    ipAddress: varchar("ip_address", { length: 64 }),
    userAgent: text("user_agent"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("sessions_token_hash_idx").on(t.tokenHash),
    index("sessions_user_id_idx").on(t.userId),
  ]
);

export const roles = pgTable(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 64 }).notNull(),
    name: varchar("name", { length: 128 }).notNull(),
    description: text("description"),
    rank: integer("rank").default(10).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("roles_slug_idx").on(t.slug)]
);

export const permissions = pgTable(
  "permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: varchar("key", { length: 128 }).notNull(),
    description: text("description"),
    roleId: uuid("role_id").references(() => roles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("permissions_key_idx").on(t.key)]
);

export const userRoles = pgTable(
  "user_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("user_roles_unique_idx").on(t.userId, t.roleId)]
);

// ============================================================================
// 2. TAXONOMY & OFFICIAL SOURCE REGISTRY
// ============================================================================

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 100 }).notNull(),
    name: varchar("name", { length: 150 }).notNull(),
    group: varchar("group", { length: 80 }).notNull(),
    description: text("description"),
    icon: varchar("icon", { length: 64 }),
    sortOrder: integer("sort_order").default(0).notNull(),
    isPriority: boolean("is_priority").default(false).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("categories_slug_idx").on(t.slug)]
);

export const subcategories = pgTable(
  "subcategories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 100 }).notNull(),
    name: varchar("name", { length: 150 }).notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("subcategories_cat_slug_idx").on(t.categoryId, t.slug)]
);

export const sources = pgTable(
  "sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 120 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    domain: varchar("domain", { length: 200 }).notNull(),
    baseUrl: text("base_url").notNull(),
    sourceType: varchar("source_type", { length: 64 }).notNull(), // official_government | state_government | regulator | national_news | sports | international_gov
    reliabilityTier: varchar("reliability_tier", { length: 32 }).default("authoritative").notNull(),
    isOfficial: boolean("is_official").default(false).notNull(),
    isEnabled: boolean("is_enabled").default(true).notNull(),
    accessNotes: text("access_notes"),
    pollingIntervalMinutes: integer("polling_interval_minutes").default(15).notNull(),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("sources_slug_idx").on(t.slug),
    index("sources_domain_idx").on(t.domain),
  ]
);

export const sourceFeeds = pgTable(
  "source_feeds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 200 }).notNull(),
    feedUrl: text("feed_url").notNull(),
    method: varchar("method", { length: 32 }).default("rss").notNull(), // rss | atom | api | html_monitor | sitemap
    defaultCategorySlug: varchar("default_category_slug", { length: 100 }).notNull(),
    tier: varchar("tier", { length: 32 }).default("general").notNull(), // breaking | migration | state | legislation | general
    etag: text("etag"),
    lastModifiedHeader: text("last_modified_header"),
    isEnabled: boolean("is_enabled").default(true).notNull(),
    lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("source_feeds_url_idx").on(t.feedUrl)]
);

export const sourceHealth = pgTable(
  "source_health",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    status: varchar("status", { length: 32 }).notNull(), // healthy | degraded | offline | restricted
    httpStatus: integer("http_status"),
    latencyMs: integer("latency_ms"),
    consecutiveFailures: integer("consecutive_failures").default(0).notNull(),
    lastError: text("last_error"),
    lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
    checkedAt: timestamp("checked_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("source_health_source_idx").on(t.sourceId)]
);

// ============================================================================
// 3. ARTICLES, CLUSTERING & SEMANTIC EMBEDDINGS
// ============================================================================

export const articles = pgTable(
  "articles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "restrict" }),
    canonicalUrl: text("canonical_url").notNull(),
    urlHash: varchar("url_hash", { length: 64 }).notNull(),
    contentHash: varchar("content_hash", { length: 64 }).notNull(),
    title: text("title").notNull(),
    excerpt: text("excerpt"),
    shortSummary: text("short_summary"),
    detailedSummary: text("detailed_summary"),
    keyTakeaways: jsonb("key_takeaways").$type<string[]>().default([]).notNull(),
    author: varchar("author", { length: 200 }),
    imageUrl: text("image_url"),
    primaryCategorySlug: varchar("primary_category_slug", { length: 100 }).notNull(),
    isOfficialAnnouncement: boolean("is_official_announcement").default(false).notNull(),
    isMigrationRelated: boolean("is_migration_related").default(false).notNull(),
    isBreaking: boolean("is_breaking").default(false).notNull(),
    importanceLevel: varchar("importance_level", { length: 32 }).default("moderate").notNull(), // critical | high | moderate | informational
    affectedVisas: jsonb("affected_visas").$type<string[]>().default([]).notNull(),
    affectedOccupations: jsonb("affected_occupations").$type<string[]>().default([]).notNull(),
    relevantStates: jsonb("relevant_states").$type<string[]>().default([]).notNull(),
    announcementDate: timestamp("announcement_date", { withTimezone: true }),
    effectiveDate: timestamp("effective_date", { withTimezone: true }),
    uncertaintyNotes: text("uncertainty_notes"),
    reviewStatus: varchar("review_status", { length: 32 }).default("auto_processed").notNull(), // auto_processed | pending_review | verified | flagged
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
    ingestedAt: timestamp("ingested_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("articles_url_hash_idx").on(t.urlHash),
    index("articles_published_idx").on(t.publishedAt),
    index("articles_category_idx").on(t.primaryCategorySlug),
    index("articles_migration_idx").on(t.isMigrationRelated),
  ]
);

export const articleVersions = pgTable(
  "article_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    articleId: uuid("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    title: text("title").notNull(),
    excerpt: text("excerpt"),
    contentHash: varchar("content_hash", { length: 64 }).notNull(),
    capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("article_versions_article_idx").on(t.articleId)]
);

export const articleCategories = pgTable(
  "article_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    articleId: uuid("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    confidence: real("confidence").default(1.0).notNull(),
  },
  (t) => [uniqueIndex("article_categories_unique_idx").on(t.articleId, t.categoryId)]
);

export const articleEntities = pgTable(
  "article_entities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    articleId: uuid("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    entityType: varchar("entity_type", { length: 48 }).notNull(), // visa_subclass | occupation | state | agency | legislation | organisation | person
    entityValue: varchar("entity_value", { length: 200 }).notNull(),
    confidence: real("confidence").default(0.9).notNull(),
  },
  (t) => [index("article_entities_val_idx").on(t.entityType, t.entityValue)]
);

export const articleEmbeddings = pgTable(
  "article_embeddings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    articleId: uuid("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    model: varchar("model", { length: 120 }).notNull(),
    embedding: vector("embedding", { dimensions: 768 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("article_embeddings_article_idx").on(t.articleId)]
);

export const storyClusters = pgTable("story_clusters", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 160 }).notNull(),
  title: text("title").notNull(),
  summary: text("summary"),
  primaryCategorySlug: varchar("primary_category_slug", { length: 100 }).notNull(),
  articleCount: integer("article_count").default(1).notNull(),
  isDeveloping: boolean("is_developing").default(true).notNull(),
  firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).defaultNow().notNull(),
  lastUpdatedAt: timestamp("last_updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const storyClusterArticles = pgTable(
  "story_cluster_articles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clusterId: uuid("cluster_id")
      .notNull()
      .references(() => storyClusters.id, { onDelete: "cascade" }),
    articleId: uuid("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").default(false).notNull(),
  },
  (t) => [uniqueIndex("story_cluster_articles_idx").on(t.clusterId, t.articleId)]
);

// ============================================================================
// 4. GOVERNMENT POLICY MONITORING & LEGISLATION
// ============================================================================

export const governmentDocuments = pgTable(
  "government_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id").references(() => sources.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    documentType: varchar("document_type", { length: 64 }).notNull(), // ministerial_direction | legislative_instrument | policy_page | media_release | tribunal_decision
    officialUrl: text("official_url").notNull(),
    currentHash: varchar("current_hash", { length: 64 }),
    isMonitored: boolean("is_monitored").default(true).notNull(),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("gov_docs_url_idx").on(t.officialUrl)]
);

export const documentVersions = pgTable(
  "document_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => governmentDocuments.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    contentHash: varchar("content_hash", { length: 64 }).notNull(),
    normalizedText: text("normalized_text").notNull(),
    diffSummary: text("diff_summary"),
    capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("doc_versions_doc_idx").on(t.documentId)]
);

export const policyChanges = pgTable(
  "policy_changes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentId: uuid("document_id").references(() => governmentDocuments.id, { onDelete: "set null" }),
    headline: text("headline").notNull(),
    category: varchar("category", { length: 80 }).notNull(),
    officialSource: varchar("official_source", { length: 200 }).notNull(),
    officialReferenceUrl: text("official_reference_url").notNull(),
    announcementDate: varchar("announcement_date", { length: 64 }).default("Not Yet Confirmed").notNull(),
    publicationDate: varchar("publication_date", { length: 64 }).default("Not Yet Confirmed").notNull(),
    effectiveDate: varchar("effective_date", { length: 64 }).default("Not Yet Confirmed").notNull(),
    previousRule: text("previous_rule").default("Unknown").notNull(),
    newRule: text("new_rule").default("Not Yet Confirmed").notNull(),
    affectedVisaSubclasses: jsonb("affected_visa_subclasses").$type<string[]>().default([]).notNull(),
    affectedApplicants: text("affected_applicants").default("Unknown").notNull(),
    transitionalArrangements: text("transitional_arrangements").default("Not Yet Confirmed").notNull(),
    practicalImplications: text("practical_implications").default("Not Yet Confirmed").notNull(),
    verificationSteps: jsonb("verification_steps").$type<string[]>().default([]).notNull(),
    aiAnalysis: text("ai_analysis"),
    priority: varchar("priority", { length: 32 }).default("moderate").notNull(), // critical | high | moderate | informational
    legalStatus: varchar("legal_status", { length: 32 }).default("unconfirmed").notNull(), // proposed | announced | enacted | in_effect | superseded | withdrawn | unconfirmed
    verificationStatus: varchar("verification_status", { length: 32 }).default("pending_human_review").notNull(), // verified | pending_human_review | unconfirmed
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("policy_changes_status_idx").on(t.legalStatus),
    index("policy_changes_priority_idx").on(t.priority),
  ]
);

export const legislation = pgTable(
  "legislation",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    registerId: varchar("register_id", { length: 80 }).notNull(),
    title: text("title").notNull(),
    legislationType: varchar("legislation_type", { length: 64 }).notNull(), // act | regulation | legislative_instrument | bill
    jurisdiction: varchar("jurisdiction", { length: 32 }).default("Commonwealth").notNull(),
    status: varchar("status", { length: 32 }).default("in_force").notNull(),
    officialUrl: text("official_url").notNull(),
    summary: text("summary"),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("legislation_register_idx").on(t.registerId)]
);

export const legislationVersions = pgTable(
  "legislation_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    legislationId: uuid("legislation_id")
      .notNull()
      .references(() => legislation.id, { onDelete: "cascade" }),
    compilationNumber: varchar("compilation_number", { length: 64 }).notNull(),
    effectiveDate: varchar("effective_date", { length: 64 }),
    changeSummary: text("change_summary"),
    officialUrl: text("official_url").notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("legislation_versions_leg_idx").on(t.legislationId)]
);

// ============================================================================
// 5. VISA, PR, OCCUPATION & STATE NOMINATION INTELLIGENCE
// ============================================================================

export const visaSubclasses = pgTable(
  "visa_subclasses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    subclass: varchar("subclass", { length: 32 }).notNull(),
    name: varchar("name", { length: 240 }).notNull(),
    category: varchar("category", { length: 80 }).notNull(), // skilled | employer_sponsored | student_graduate | family_partner | visitor_whv | innovation | parent | bridging | legacy
    residencyType: varchar("residency_type", { length: 32 }).notNull(), // permanent | temporary | provisional | bridging
    currentStatus: varchar("current_status", { length: 32 }).default("open").notNull(), // open | closed_new_applicants | legacy | transitional
    overview: text("overview").notNull(),
    duration: text("duration").notNull(),
    applicationChargesNote: text("application_charges_note").notNull(),
    processingTimeNote: text("processing_time_note").notNull(),
    workRights: text("work_rights").notNull(),
    studyRights: text("study_rights").notNull(),
    familyInclusion: text("family_inclusion").notNull(),
    englishRequirements: text("english_requirements").notNull(),
    sponsorshipRequirements: text("sponsorship_requirements").notNull(),
    occupationRequirements: text("occupation_requirements").notNull(),
    prPathways: text("pr_pathways").notNull(),
    pointsTested: boolean("points_tested").default(false).notNull(),
    officialUrl: text("official_url").notNull(),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("visa_subclasses_code_idx").on(t.subclass)]
);

export const visaRequirements = pgTable(
  "visa_requirements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    visaId: uuid("visa_id")
      .notNull()
      .references(() => visaSubclasses.id, { onDelete: "cascade" }),
    requirementType: varchar("requirement_type", { length: 64 }).notNull(), // eligibility | age | english | skills | financial | health | character | application
    title: varchar("title", { length: 200 }).notNull(),
    details: text("details").notNull(),
    officialSourceUrl: text("official_source_url").notNull(),
    effectiveDate: varchar("effective_date", { length: 64 }).default("Check official portal").notNull(),
  },
  (t) => [index("visa_requirements_visa_idx").on(t.visaId)]
);

export const visaChanges = pgTable(
  "visa_changes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    visaId: uuid("visa_id")
      .notNull()
      .references(() => visaSubclasses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    effectiveDate: varchar("effective_date", { length: 64 }).default("Not Yet Confirmed").notNull(),
    legalStatus: varchar("legal_status", { length: 32 }).default("announced").notNull(),
    officialUrl: text("official_url").notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("visa_changes_visa_idx").on(t.visaId)]
);

export const skillsAssessmentAuthorities = pgTable(
  "skills_assessment_authorities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 40 }).notNull(),
    name: varchar("name", { length: 240 }).notNull(),
    officialUrl: text("official_url").notNull(),
    sector: varchar("sector", { length: 120 }).notNull(),
    notes: text("notes"),
  },
  (t) => [uniqueIndex("saa_code_idx").on(t.code)]
);

export const occupations = pgTable(
  "occupations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 32 }).notNull(), // ANZSCO / OSCA code
    classificationSystem: varchar("classification_system", { length: 32 }).default("ANZSCO").notNull(),
    title: varchar("title", { length: 240 }).notNull(),
    industry: varchar("industry", { length: 120 }).notNull(),
    skillLevel: integer("skill_level"),
    assessingAuthorityCode: varchar("assessing_authority_code", { length: 40 }).notNull(),
    eligibleVisas: jsonb("eligible_visas").$type<string[]>().default([]).notNull(),
    applicableLists: jsonb("applicable_lists").$type<string[]>().default([]).notNull(), // MLTSSL | STSOL | ROL | CSOL
    stateNotes: text("state_notes"),
    shortageStatus: varchar("shortage_status", { length: 80 }).default("Verify via Jobs and Skills Australia").notNull(),
    salaryThresholdNote: text("salary_threshold_note"),
    officialUrl: text("official_url").notNull(),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("occupations_code_sys_idx").on(t.code, t.classificationSystem),
    index("occupations_title_idx").on(t.title),
  ]
);

export const occupationLists = pgTable(
  "occupation_lists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 48 }).notNull(), // CSOL | MLTSSL | STSOL | ROL
    name: varchar("name", { length: 200 }).notNull(),
    description: text("description"),
    officialUrl: text("official_url").notNull(),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("occ_lists_code_idx").on(t.code)]
);

export const occupationListVersions = pgTable(
  "occupation_list_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    listId: uuid("list_id")
      .notNull()
      .references(() => occupationLists.id, { onDelete: "cascade" }),
    instrumentReference: varchar("instrument_reference", { length: 160 }).notNull(),
    effectiveDate: varchar("effective_date", { length: 64 }).default("Not Yet Confirmed").notNull(),
    summary: text("summary"),
    officialUrl: text("official_url").notNull(),
    capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("occ_list_versions_idx").on(t.listId)]
);

export const stateNominationPrograms = pgTable(
  "state_nomination_programs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stateCode: varchar("state_code", { length: 10 }).notNull(), // NSW | VIC | QLD | WA | SA | TAS | ACT | NT
    stateName: varchar("state_name", { length: 100 }).notNull(),
    portalName: varchar("portal_name", { length: 160 }).notNull(),
    officialUrl: text("official_url").notNull(),
    programStatus: varchar("program_status", { length: 64 }).default("Check Official Portal").notNull(),
    subclass190Info: text("subclass_190_info").notNull(),
    subclass491Info: text("subclass_491_info").notNull(),
    roiRequirement: text("roi_requirement").notNull(),
    eoiRequirement: text("eoi_requirement").notNull(),
    onshoreEligibility: text("onshore_eligibility").notNull(),
    offshoreEligibility: text("offshore_eligibility").notNull(),
    residencyRequirements: text("residency_requirements").notNull(),
    employmentRequirements: text("employment_requirements").notNull(),
    prioritySectors: jsonb("priority_sectors").$type<string[]>().default([]).notNull(),
    allocationNote: text("allocation_note").default("Check official program year allocation").notNull(),
    restrictionsNote: text("restrictions_note"),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("state_nom_code_idx").on(t.stateCode)]
);

export const nominationProgramVersions = pgTable(
  "nomination_program_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    programId: uuid("program_id")
      .notNull()
      .references(() => stateNominationPrograms.id, { onDelete: "cascade" }),
    programYear: varchar("program_year", { length: 32 }).notNull(),
    changeSummary: text("change_summary").notNull(),
    officialUrl: text("official_url").notNull(),
    capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("nom_prog_versions_idx").on(t.programId)]
);

export const invitationRounds = pgTable("invitation_rounds", {
  id: uuid("id").defaultRandom().primaryKey(),
  program: varchar("program", { length: 80 }).notNull(), // SkillSelect_189 | SkillSelect_491 | State_Nomination
  stateCode: varchar("state_code", { length: 10 }),
  roundDate: varchar("round_date", { length: 64 }).notNull(),
  invitationsIssued: integer("invitations_issued"),
  minimumPoints: integer("minimum_points"),
  occupationNotes: text("occupation_notes"),
  officialUrl: text("official_url").notNull(),
  verified: boolean("verified").default(false).notNull(),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow().notNull(),
});

export const migrationStatistics = pgTable("migration_statistics", {
  id: uuid("id").defaultRandom().primaryKey(),
  metricKey: varchar("metric_key", { length: 100 }).notNull(),
  label: varchar("label", { length: 200 }).notNull(),
  period: varchar("period", { length: 64 }).notNull(),
  valueText: varchar("value_text", { length: 120 }).notNull(),
  sourceName: varchar("source_name", { length: 200 }).notNull(),
  officialUrl: text("official_url").notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
});

export const economicIndicators = pgTable("economic_indicators", {
  id: uuid("id").defaultRandom().primaryKey(),
  indicatorKey: varchar("indicator_key", { length: 100 }).notNull(),
  label: varchar("label", { length: 200 }).notNull(),
  period: varchar("period", { length: 64 }).notNull(),
  valueText: varchar("value_text", { length: 120 }).notNull(),
  sourceName: varchar("source_name", { length: 200 }).notNull(),
  officialUrl: text("official_url").notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 6. USER WORKSPACE, BOOKMARKS, WATCHLISTS & NOTIFICATIONS
// ============================================================================

export const userPreferences = pgTable(
  "user_preferences",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    theme: varchar("theme", { length: 24 }).default("system").notNull(),
    pinnedCategories: jsonb("pinned_categories").$type<string[]>().default([]).notNull(),
    followedStates: jsonb("followed_states").$type<string[]>().default([]).notNull(),
    followedVisas: jsonb("followed_visas").$type<string[]>().default([]).notNull(),
    digestFrequency: varchar("digest_frequency", { length: 32 }).default("daily").notNull(),
    quietHoursStart: varchar("quiet_hours_start", { length: 10 }),
    quietHoursEnd: varchar("quiet_hours_end", { length: 10 }),
    emailNotifications: boolean("email_notifications").default(true).notNull(),
    pushNotifications: boolean("push_notifications").default(false).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("user_prefs_user_idx").on(t.userId)]
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemType: varchar("item_type", { length: 32 }).notNull(), // article | policy | visa | state | occupation | report
    itemId: varchar("item_id", { length: 160 }).notNull(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("bookmarks_user_item_idx").on(t.userId, t.itemType, t.itemId)]
);

export const watchlists = pgTable(
  "watchlists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    watchlistType: varchar("watchlist_type", { length: 32 }).notNull(), // visa | occupation | state | keyword | mixed
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("watchlists_user_idx").on(t.userId)]
);

export const watchlistItems = pgTable(
  "watchlist_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    watchlistId: uuid("watchlist_id")
      .notNull()
      .references(() => watchlists.id, { onDelete: "cascade" }),
    itemType: varchar("item_type", { length: 32 }).notNull(),
    itemKey: varchar("item_key", { length: 160 }).notNull(),
    label: varchar("label", { length: 240 }).notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("watchlist_items_unique_idx").on(t.watchlistId, t.itemType, t.itemKey)]
);

export const alertRules = pgTable(
  "alert_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    topicType: varchar("topic_type", { length: 48 }).notNull(), // migration_policy | pr_update | visa | state | occupation | invitation | legislation | breaking | weather | keyword | source
    matchValue: varchar("match_value", { length: 200 }).notNull(),
    channels: jsonb("channels").$type<string[]>().default(["in_app"]).notNull(),
    frequency: varchar("frequency", { length: 32 }).default("immediate").notNull(), // immediate | daily | weekly
    isEnabled: boolean("is_enabled").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("alert_rules_user_idx").on(t.userId)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dedupeKey: varchar("dedupe_key", { length: 160 }).notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    severity: varchar("severity", { length: 24 }).default("info").notNull(), // critical | high | info
    linkUrl: text("link_url"),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("notifications_user_dedupe_idx").on(t.userId, t.dedupeKey),
    index("notifications_user_read_idx").on(t.userId, t.isRead),
  ]
);

export const notificationDeliveries = pgTable(
  "notification_deliveries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    notificationId: uuid("notification_id")
      .notNull()
      .references(() => notifications.id, { onDelete: "cascade" }),
    channel: varchar("channel", { length: 32 }).notNull(), // in_app | email | push
    status: varchar("status", { length: 32 }).notNull(), // queued | sent | failed | skipped
    providerResponse: text("provider_response"),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("notif_deliveries_notif_idx").on(t.notificationId)]
);

// ============================================================================
// 7. AI RESEARCH ASSISTANT, NOTES & INTELLIGENCE REPORTS
// ============================================================================

export const researchConversations = pgTable(
  "research_conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    title: varchar("title", { length: 240 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("research_conv_user_idx").on(t.userId)]
);

export const researchMessages = pgTable(
  "research_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => researchConversations.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 24 }).notNull(), // user | assistant
    content: text("content").notNull(),
    citations: jsonb("citations")
      .$type<Array<{ title: string; url: string; source: string; date?: string }>>()
      .default([])
      .notNull(),
    modelUsed: varchar("model_used", { length: 120 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("research_msgs_conv_idx").on(t.conversationId)]
);

export const researchNotes = pgTable(
  "research_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 240 }).notNull(),
    body: text("body").notNull(),
    tags: jsonb("tags").$type<string[]>().default([]).notNull(),
    isTeamShared: boolean("is_team_shared").default(false).notNull(),
    dueDate: varchar("due_date", { length: 32 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("research_notes_user_idx").on(t.userId)]
);

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reportType: varchar("report_type", { length: 64 }).notNull(), // morning_briefing | daily_migration | daily_pr_visa | state_nomination | weekly_policy | weekly_national | monthly_trends | custom
    title: varchar("title", { length: 240 }).notNull(),
    executiveSummary: text("executive_summary").notNull(),
    sections: jsonb("sections")
      .$type<Array<{ heading: string; content: string; bullets: string[] }>>()
      .default([])
      .notNull(),
    citations: jsonb("citations")
      .$type<Array<{ title: string; url: string; source: string; publishedAt?: string }>>()
      .default([])
      .notNull(),
    generatedByUserId: uuid("generated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    modelUsed: varchar("model_used", { length: 120 }),
    generatedAt: timestamp("generated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("reports_type_idx").on(t.reportType, t.generatedAt)]
);

export const reportSchedules = pgTable("report_schedules", {
  id: uuid("id").defaultRandom().primaryKey(),
  reportType: varchar("report_type", { length: 64 }).notNull(),
  cronExpression: varchar("cron_expression", { length: 64 }).notNull(),
  timezone: varchar("timezone", { length: 64 }).default("Australia/Sydney").notNull(),
  isEnabled: boolean("is_enabled").default(true).notNull(),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 8. OPERATIONS, INGESTION, AI TELEMETRY, SETTINGS & AUDIT LOGS
// ============================================================================

export const ingestionJobs = pgTable(
  "ingestion_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tier: varchar("tier", { length: 32 }).notNull(),
    status: varchar("status", { length: 32 }).notNull(), // running | completed | partial | failed
    sourcesProcessed: integer("sources_processed").default(0).notNull(),
    articlesIngested: integer("articles_ingested").default(0).notNull(),
    articlesUpdated: integer("articles_updated").default(0).notNull(),
    duplicatesSkipped: integer("duplicates_skipped").default(0).notNull(),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("ingestion_jobs_started_idx").on(t.startedAt)]
);

export const ingestionLogs = pgTable(
  "ingestion_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jobId: uuid("job_id").references(() => ingestionJobs.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id").references(() => sources.id, { onDelete: "set null" }),
    level: varchar("level", { length: 16 }).default("info").notNull(),
    message: text("message").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("ingestion_logs_job_idx").on(t.jobId)]
);

export const aiProcessingJobs = pgTable("ai_processing_jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  jobType: varchar("job_type", { length: 48 }).notNull(), // summarize | classify | embed | policy_diff | briefing | assistant
  targetId: varchar("target_id", { length: 160 }),
  status: varchar("status", { length: 32 }).notNull(),
  model: varchar("model", { length: 120 }).notNull(),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const aiUsageLogs = pgTable(
  "ai_usage_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    feature: varchar("feature", { length: 64 }).notNull(),
    model: varchar("model", { length: 120 }).notNull(),
    promptTokens: integer("prompt_tokens").default(0).notNull(),
    outputTokens: integer("output_tokens").default(0).notNull(),
    totalTokens: integer("total_tokens").default(0).notNull(),
    latencyMs: integer("latency_ms").default(0).notNull(),
    success: boolean("success").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("ai_usage_created_idx").on(t.createdAt)]
);

export const applicationSettings = pgTable(
  "application_settings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: varchar("key", { length: 120 }).notNull(),
    value: jsonb("value").notNull(),
    description: text("description"),
    updatedByUserId: uuid("updated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("app_settings_key_idx").on(t.key)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    actorEmail: varchar("actor_email", { length: 255 }),
    action: varchar("action", { length: 120 }).notNull(),
    resourceType: varchar("resource_type", { length: 64 }).notNull(),
    resourceId: varchar("resource_id", { length: 160 }),
    ipAddress: varchar("ip_address", { length: 64 }),
    details: jsonb("details").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)]
);

CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" varchar(64) NOT NULL,
	"provider_account_id" varchar(255) NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"expires_at" integer,
	"token_type" varchar(64),
	"scope" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_processing_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_type" varchar(48) NOT NULL,
	"target_id" varchar(160),
	"status" varchar(32) NOT NULL,
	"model" varchar(120) NOT NULL,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "ai_usage_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"feature" varchar(64) NOT NULL,
	"model" varchar(120) NOT NULL,
	"prompt_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"total_tokens" integer DEFAULT 0 NOT NULL,
	"latency_ms" integer DEFAULT 0 NOT NULL,
	"success" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "alert_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(160) NOT NULL,
	"topic_type" varchar(48) NOT NULL,
	"match_value" varchar(200) NOT NULL,
	"channels" jsonb DEFAULT '["in_app"]'::jsonb NOT NULL,
	"frequency" varchar(32) DEFAULT 'immediate' NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "application_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar(120) NOT NULL,
	"value" jsonb NOT NULL,
	"description" text,
	"updated_by_user_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "article_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"article_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"confidence" real DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "article_embeddings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"article_id" uuid NOT NULL,
	"model" varchar(120) NOT NULL,
	"embedding" vector(768) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "article_entities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"article_id" uuid NOT NULL,
	"entity_type" varchar(48) NOT NULL,
	"entity_value" varchar(200) NOT NULL,
	"confidence" real DEFAULT 0.9 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "article_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"article_id" uuid NOT NULL,
	"version_number" integer NOT NULL,
	"title" text NOT NULL,
	"excerpt" text,
	"content_hash" varchar(64) NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"canonical_url" text NOT NULL,
	"url_hash" varchar(64) NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"title" text NOT NULL,
	"excerpt" text,
	"short_summary" text,
	"detailed_summary" text,
	"key_takeaways" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"author" varchar(200),
	"image_url" text,
	"primary_category_slug" varchar(100) NOT NULL,
	"is_official_announcement" boolean DEFAULT false NOT NULL,
	"is_migration_related" boolean DEFAULT false NOT NULL,
	"is_breaking" boolean DEFAULT false NOT NULL,
	"importance_level" varchar(32) DEFAULT 'moderate' NOT NULL,
	"affected_visas" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"affected_occupations" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"relevant_states" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"announcement_date" timestamp with time zone,
	"effective_date" timestamp with time zone,
	"uncertainty_notes" text,
	"review_status" varchar(32) DEFAULT 'auto_processed' NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	"ingested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" uuid,
	"actor_email" varchar(255),
	"action" varchar(120) NOT NULL,
	"resource_type" varchar(64) NOT NULL,
	"resource_id" varchar(160),
	"ip_address" varchar(64),
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookmarks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"item_type" varchar(32) NOT NULL,
	"item_id" varchar(160) NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(100) NOT NULL,
	"name" varchar(150) NOT NULL,
	"group" varchar(80) NOT NULL,
	"description" text,
	"icon" varchar(64),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_priority" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"version_number" integer NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"normalized_text" text NOT NULL,
	"diff_summary" text,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "economic_indicators" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"indicator_key" varchar(100) NOT NULL,
	"label" varchar(200) NOT NULL,
	"period" varchar(64) NOT NULL,
	"value_text" varchar(120) NOT NULL,
	"source_name" varchar(200) NOT NULL,
	"official_url" text NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "government_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid,
	"title" text NOT NULL,
	"document_type" varchar(64) NOT NULL,
	"official_url" text NOT NULL,
	"current_hash" varchar(64),
	"is_monitored" boolean DEFAULT true NOT NULL,
	"last_checked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ingestion_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tier" varchar(32) NOT NULL,
	"status" varchar(32) NOT NULL,
	"sources_processed" integer DEFAULT 0 NOT NULL,
	"articles_ingested" integer DEFAULT 0 NOT NULL,
	"articles_updated" integer DEFAULT 0 NOT NULL,
	"duplicates_skipped" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "ingestion_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid,
	"source_id" uuid,
	"level" varchar(16) DEFAULT 'info' NOT NULL,
	"message" text NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invitation_rounds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program" varchar(80) NOT NULL,
	"state_code" varchar(10),
	"round_date" varchar(64) NOT NULL,
	"invitations_issued" integer,
	"minimum_points" integer,
	"occupation_notes" text,
	"official_url" text NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "legislation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"register_id" varchar(80) NOT NULL,
	"title" text NOT NULL,
	"legislation_type" varchar(64) NOT NULL,
	"jurisdiction" varchar(32) DEFAULT 'Commonwealth' NOT NULL,
	"status" varchar(32) DEFAULT 'in_force' NOT NULL,
	"official_url" text NOT NULL,
	"summary" text,
	"last_checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "legislation_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"legislation_id" uuid NOT NULL,
	"compilation_number" varchar(64) NOT NULL,
	"effective_date" varchar(64),
	"change_summary" text,
	"official_url" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_statistics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"metric_key" varchar(100) NOT NULL,
	"label" varchar(200) NOT NULL,
	"period" varchar(64) NOT NULL,
	"value_text" varchar(120) NOT NULL,
	"source_name" varchar(200) NOT NULL,
	"official_url" text NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nomination_program_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"program_year" varchar(32) NOT NULL,
	"change_summary" text NOT NULL,
	"official_url" text NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notification_id" uuid NOT NULL,
	"channel" varchar(32) NOT NULL,
	"status" varchar(32) NOT NULL,
	"provider_response" text,
	"delivered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"dedupe_key" varchar(160) NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"severity" varchar(24) DEFAULT 'info' NOT NULL,
	"link_url" text,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "occupation_list_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"list_id" uuid NOT NULL,
	"instrument_reference" varchar(160) NOT NULL,
	"effective_date" varchar(64) DEFAULT 'Not Yet Confirmed' NOT NULL,
	"summary" text,
	"official_url" text NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "occupation_lists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(48) NOT NULL,
	"name" varchar(200) NOT NULL,
	"description" text,
	"official_url" text NOT NULL,
	"last_verified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "occupations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(32) NOT NULL,
	"classification_system" varchar(32) DEFAULT 'ANZSCO' NOT NULL,
	"title" varchar(240) NOT NULL,
	"industry" varchar(120) NOT NULL,
	"skill_level" integer,
	"assessing_authority_code" varchar(40) NOT NULL,
	"eligible_visas" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"applicable_lists" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"state_notes" text,
	"shortage_status" varchar(80) DEFAULT 'Verify via Jobs and Skills Australia' NOT NULL,
	"salary_threshold_note" text,
	"official_url" text NOT NULL,
	"last_verified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar(128) NOT NULL,
	"description" text,
	"role_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "policy_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid,
	"headline" text NOT NULL,
	"category" varchar(80) NOT NULL,
	"official_source" varchar(200) NOT NULL,
	"official_reference_url" text NOT NULL,
	"announcement_date" varchar(64) DEFAULT 'Not Yet Confirmed' NOT NULL,
	"publication_date" varchar(64) DEFAULT 'Not Yet Confirmed' NOT NULL,
	"effective_date" varchar(64) DEFAULT 'Not Yet Confirmed' NOT NULL,
	"previous_rule" text DEFAULT 'Unknown' NOT NULL,
	"new_rule" text DEFAULT 'Not Yet Confirmed' NOT NULL,
	"affected_visa_subclasses" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"affected_applicants" text DEFAULT 'Unknown' NOT NULL,
	"transitional_arrangements" text DEFAULT 'Not Yet Confirmed' NOT NULL,
	"practical_implications" text DEFAULT 'Not Yet Confirmed' NOT NULL,
	"verification_steps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"ai_analysis" text,
	"priority" varchar(32) DEFAULT 'moderate' NOT NULL,
	"legal_status" varchar(32) DEFAULT 'unconfirmed' NOT NULL,
	"verification_status" varchar(32) DEFAULT 'pending_human_review' NOT NULL,
	"last_checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "report_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_type" varchar(64) NOT NULL,
	"cron_expression" varchar(64) NOT NULL,
	"timezone" varchar(64) DEFAULT 'Australia/Sydney' NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"last_run_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_type" varchar(64) NOT NULL,
	"title" varchar(240) NOT NULL,
	"executive_summary" text NOT NULL,
	"sections" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"citations" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"generated_by_user_id" uuid,
	"model_used" varchar(120),
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"title" varchar(240) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"role" varchar(24) NOT NULL,
	"content" text NOT NULL,
	"citations" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"model_used" varchar(120),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" varchar(240) NOT NULL,
	"body" text NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_team_shared" boolean DEFAULT false NOT NULL,
	"due_date" varchar(32),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(64) NOT NULL,
	"name" varchar(128) NOT NULL,
	"description" text,
	"rank" integer DEFAULT 10 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(128) NOT NULL,
	"ip_address" varchar(64),
	"user_agent" text,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "skills_assessment_authorities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(40) NOT NULL,
	"name" varchar(240) NOT NULL,
	"official_url" text NOT NULL,
	"sector" varchar(120) NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "source_feeds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"name" varchar(200) NOT NULL,
	"feed_url" text NOT NULL,
	"method" varchar(32) DEFAULT 'rss' NOT NULL,
	"default_category_slug" varchar(100) NOT NULL,
	"tier" varchar(32) DEFAULT 'general' NOT NULL,
	"etag" text,
	"last_modified_header" text,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"last_fetched_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "source_health" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"status" varchar(32) NOT NULL,
	"http_status" integer,
	"latency_ms" integer,
	"consecutive_failures" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"last_success_at" timestamp with time zone,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(120) NOT NULL,
	"name" varchar(200) NOT NULL,
	"domain" varchar(200) NOT NULL,
	"base_url" text NOT NULL,
	"source_type" varchar(64) NOT NULL,
	"reliability_tier" varchar(32) DEFAULT 'authoritative' NOT NULL,
	"is_official" boolean DEFAULT false NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"access_notes" text,
	"polling_interval_minutes" integer DEFAULT 15 NOT NULL,
	"last_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "state_nomination_programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"state_code" varchar(10) NOT NULL,
	"state_name" varchar(100) NOT NULL,
	"portal_name" varchar(160) NOT NULL,
	"official_url" text NOT NULL,
	"program_status" varchar(64) DEFAULT 'Check Official Portal' NOT NULL,
	"subclass_190_info" text NOT NULL,
	"subclass_491_info" text NOT NULL,
	"roi_requirement" text NOT NULL,
	"eoi_requirement" text NOT NULL,
	"onshore_eligibility" text NOT NULL,
	"offshore_eligibility" text NOT NULL,
	"residency_requirements" text NOT NULL,
	"employment_requirements" text NOT NULL,
	"priority_sectors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"allocation_note" text DEFAULT 'Check official program year allocation' NOT NULL,
	"restrictions_note" text,
	"last_verified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "story_cluster_articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cluster_id" uuid NOT NULL,
	"article_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "story_clusters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(160) NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"primary_category_slug" varchar(100) NOT NULL,
	"article_count" integer DEFAULT 1 NOT NULL,
	"is_developing" boolean DEFAULT true NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subcategories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"slug" varchar(100) NOT NULL,
	"name" varchar(150) NOT NULL,
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"theme" varchar(24) DEFAULT 'system' NOT NULL,
	"pinned_categories" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"followed_states" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"followed_visas" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"digest_frequency" varchar(32) DEFAULT 'daily' NOT NULL,
	"quiet_hours_start" varchar(10),
	"quiet_hours_end" varchar(10),
	"email_notifications" boolean DEFAULT true NOT NULL,
	"push_notifications" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"name" varchar(200) NOT NULL,
	"password_hash" text,
	"email_verified_at" timestamp with time zone,
	"image" text,
	"mfa_enabled" boolean DEFAULT false NOT NULL,
	"mfa_secret" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visa_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visa_id" uuid NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"effective_date" varchar(64) DEFAULT 'Not Yet Confirmed' NOT NULL,
	"legal_status" varchar(32) DEFAULT 'announced' NOT NULL,
	"official_url" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visa_requirements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visa_id" uuid NOT NULL,
	"requirement_type" varchar(64) NOT NULL,
	"title" varchar(200) NOT NULL,
	"details" text NOT NULL,
	"official_source_url" text NOT NULL,
	"effective_date" varchar(64) DEFAULT 'Check official portal' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visa_subclasses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subclass" varchar(32) NOT NULL,
	"name" varchar(240) NOT NULL,
	"category" varchar(80) NOT NULL,
	"residency_type" varchar(32) NOT NULL,
	"current_status" varchar(32) DEFAULT 'open' NOT NULL,
	"overview" text NOT NULL,
	"duration" text NOT NULL,
	"application_charges_note" text NOT NULL,
	"processing_time_note" text NOT NULL,
	"work_rights" text NOT NULL,
	"study_rights" text NOT NULL,
	"family_inclusion" text NOT NULL,
	"english_requirements" text NOT NULL,
	"sponsorship_requirements" text NOT NULL,
	"occupation_requirements" text NOT NULL,
	"pr_pathways" text NOT NULL,
	"points_tested" boolean DEFAULT false NOT NULL,
	"official_url" text NOT NULL,
	"last_verified_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "watchlist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"watchlist_id" uuid NOT NULL,
	"item_type" varchar(32) NOT NULL,
	"item_key" varchar(160) NOT NULL,
	"label" varchar(240) NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "watchlists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(160) NOT NULL,
	"watchlist_type" varchar(32) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alert_rules" ADD CONSTRAINT "alert_rules_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_settings" ADD CONSTRAINT "application_settings_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_categories" ADD CONSTRAINT "article_categories_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_categories" ADD CONSTRAINT "article_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_embeddings" ADD CONSTRAINT "article_embeddings_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_entities" ADD CONSTRAINT "article_entities_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "article_versions" ADD CONSTRAINT "article_versions_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_versions" ADD CONSTRAINT "document_versions_document_id_government_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."government_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "government_documents" ADD CONSTRAINT "government_documents_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingestion_logs" ADD CONSTRAINT "ingestion_logs_job_id_ingestion_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."ingestion_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ingestion_logs" ADD CONSTRAINT "ingestion_logs_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legislation_versions" ADD CONSTRAINT "legislation_versions_legislation_id_legislation_id_fk" FOREIGN KEY ("legislation_id") REFERENCES "public"."legislation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nomination_program_versions" ADD CONSTRAINT "nomination_program_versions_program_id_state_nomination_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."state_nomination_programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_notification_id_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "occupation_list_versions" ADD CONSTRAINT "occupation_list_versions_list_id_occupation_lists_id_fk" FOREIGN KEY ("list_id") REFERENCES "public"."occupation_lists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permissions" ADD CONSTRAINT "permissions_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "policy_changes" ADD CONSTRAINT "policy_changes_document_id_government_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."government_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_generated_by_user_id_users_id_fk" FOREIGN KEY ("generated_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_conversations" ADD CONSTRAINT "research_conversations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_messages" ADD CONSTRAINT "research_messages_conversation_id_research_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."research_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_notes" ADD CONSTRAINT "research_notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_feeds" ADD CONSTRAINT "source_feeds_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_health" ADD CONSTRAINT "source_health_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_cluster_articles" ADD CONSTRAINT "story_cluster_articles_cluster_id_story_clusters_id_fk" FOREIGN KEY ("cluster_id") REFERENCES "public"."story_clusters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_cluster_articles" ADD CONSTRAINT "story_cluster_articles_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subcategories" ADD CONSTRAINT "subcategories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visa_changes" ADD CONSTRAINT "visa_changes_visa_id_visa_subclasses_id_fk" FOREIGN KEY ("visa_id") REFERENCES "public"."visa_subclasses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visa_requirements" ADD CONSTRAINT "visa_requirements_visa_id_visa_subclasses_id_fk" FOREIGN KEY ("visa_id") REFERENCES "public"."visa_subclasses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchlist_items" ADD CONSTRAINT "watchlist_items_watchlist_id_watchlists_id_fk" FOREIGN KEY ("watchlist_id") REFERENCES "public"."watchlists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchlists" ADD CONSTRAINT "watchlists_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_provider_idx" ON "accounts" USING btree ("provider","provider_account_id");--> statement-breakpoint
CREATE INDEX "ai_usage_created_idx" ON "ai_usage_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "alert_rules_user_idx" ON "alert_rules" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "app_settings_key_idx" ON "application_settings" USING btree ("key");--> statement-breakpoint
CREATE UNIQUE INDEX "article_categories_unique_idx" ON "article_categories" USING btree ("article_id","category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "article_embeddings_article_idx" ON "article_embeddings" USING btree ("article_id");--> statement-breakpoint
CREATE INDEX "article_entities_val_idx" ON "article_entities" USING btree ("entity_type","entity_value");--> statement-breakpoint
CREATE INDEX "article_versions_article_idx" ON "article_versions" USING btree ("article_id");--> statement-breakpoint
CREATE UNIQUE INDEX "articles_url_hash_idx" ON "articles" USING btree ("url_hash");--> statement-breakpoint
CREATE INDEX "articles_published_idx" ON "articles" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "articles_category_idx" ON "articles" USING btree ("primary_category_slug");--> statement-breakpoint
CREATE INDEX "articles_migration_idx" ON "articles" USING btree ("is_migration_related");--> statement-breakpoint
CREATE INDEX "audit_logs_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "bookmarks_user_item_idx" ON "bookmarks" USING btree ("user_id","item_type","item_id");--> statement-breakpoint
CREATE UNIQUE INDEX "categories_slug_idx" ON "categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "doc_versions_doc_idx" ON "document_versions" USING btree ("document_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gov_docs_url_idx" ON "government_documents" USING btree ("official_url");--> statement-breakpoint
CREATE INDEX "ingestion_jobs_started_idx" ON "ingestion_jobs" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "ingestion_logs_job_idx" ON "ingestion_logs" USING btree ("job_id");--> statement-breakpoint
CREATE UNIQUE INDEX "legislation_register_idx" ON "legislation" USING btree ("register_id");--> statement-breakpoint
CREATE INDEX "legislation_versions_leg_idx" ON "legislation_versions" USING btree ("legislation_id");--> statement-breakpoint
CREATE INDEX "nom_prog_versions_idx" ON "nomination_program_versions" USING btree ("program_id");--> statement-breakpoint
CREATE INDEX "notif_deliveries_notif_idx" ON "notification_deliveries" USING btree ("notification_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_user_dedupe_idx" ON "notifications" USING btree ("user_id","dedupe_key");--> statement-breakpoint
CREATE INDEX "notifications_user_read_idx" ON "notifications" USING btree ("user_id","is_read");--> statement-breakpoint
CREATE INDEX "occ_list_versions_idx" ON "occupation_list_versions" USING btree ("list_id");--> statement-breakpoint
CREATE UNIQUE INDEX "occ_lists_code_idx" ON "occupation_lists" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "occupations_code_sys_idx" ON "occupations" USING btree ("code","classification_system");--> statement-breakpoint
CREATE INDEX "occupations_title_idx" ON "occupations" USING btree ("title");--> statement-breakpoint
CREATE INDEX "permissions_key_idx" ON "permissions" USING btree ("key");--> statement-breakpoint
CREATE INDEX "policy_changes_status_idx" ON "policy_changes" USING btree ("legal_status");--> statement-breakpoint
CREATE INDEX "policy_changes_priority_idx" ON "policy_changes" USING btree ("priority");--> statement-breakpoint
CREATE INDEX "reports_type_idx" ON "reports" USING btree ("report_type","generated_at");--> statement-breakpoint
CREATE INDEX "research_conv_user_idx" ON "research_conversations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "research_msgs_conv_idx" ON "research_messages" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "research_notes_user_idx" ON "research_notes" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "roles_slug_idx" ON "roles" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_token_hash_idx" ON "sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "saa_code_idx" ON "skills_assessment_authorities" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "source_feeds_url_idx" ON "source_feeds" USING btree ("feed_url");--> statement-breakpoint
CREATE INDEX "source_health_source_idx" ON "source_health" USING btree ("source_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sources_slug_idx" ON "sources" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "sources_domain_idx" ON "sources" USING btree ("domain");--> statement-breakpoint
CREATE UNIQUE INDEX "state_nom_code_idx" ON "state_nomination_programs" USING btree ("state_code");--> statement-breakpoint
CREATE UNIQUE INDEX "story_cluster_articles_idx" ON "story_cluster_articles" USING btree ("cluster_id","article_id");--> statement-breakpoint
CREATE UNIQUE INDEX "subcategories_cat_slug_idx" ON "subcategories" USING btree ("category_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "user_prefs_user_idx" ON "user_preferences" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_roles_unique_idx" ON "user_roles" USING btree ("user_id","role_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "visa_changes_visa_idx" ON "visa_changes" USING btree ("visa_id");--> statement-breakpoint
CREATE INDEX "visa_requirements_visa_idx" ON "visa_requirements" USING btree ("visa_id");--> statement-breakpoint
CREATE UNIQUE INDEX "visa_subclasses_code_idx" ON "visa_subclasses" USING btree ("subclass");--> statement-breakpoint
CREATE UNIQUE INDEX "watchlist_items_unique_idx" ON "watchlist_items" USING btree ("watchlist_id","item_type","item_key");--> statement-breakpoint
CREATE INDEX "watchlists_user_idx" ON "watchlists" USING btree ("user_id");
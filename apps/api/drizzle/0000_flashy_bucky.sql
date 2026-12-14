CREATE TYPE "public"."role" AS ENUM('ADMIN', 'SALES');--> statement-breakpoint
CREATE TYPE "public"."segment" AS ENUM('B2G', 'B2B');--> statement-breakpoint
CREATE TYPE "public"."visit_status" AS ENUM('NOT_VISITED', 'VISITED');--> statement-breakpoint
CREATE TABLE "activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_id" text,
	"entity_name" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_region" text NOT NULL,
	"segment" "segment" NOT NULL,
	"visit_date" date NOT NULL,
	"status" "visit_status" DEFAULT 'NOT_VISITED' NOT NULL,
	"sales_id" uuid NOT NULL,
	"visited_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entities" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"segment" "segment" NOT NULL,
	"region" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "role" DEFAULT 'SALES' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_entity_id_entities_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."entities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_sales_id_users_id_fk" FOREIGN KEY ("sales_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_filter_idx" ON "activities" USING btree ("segment","status","visit_date");--> statement-breakpoint
CREATE INDEX "activities_sales_idx" ON "activities" USING btree ("sales_id");--> statement-breakpoint
CREATE UNIQUE INDEX "activities_unique_visit_idx" ON "activities" USING btree ("sales_id","entity_name","entity_type","visit_date");
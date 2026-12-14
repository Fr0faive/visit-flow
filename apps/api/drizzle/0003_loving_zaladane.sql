ALTER TABLE "entities" ADD COLUMN "archived_at" timestamp;--> statement-breakpoint
CREATE UNIQUE INDEX "entities_name_type_idx" ON "entities" USING btree (lower("name"),"type");
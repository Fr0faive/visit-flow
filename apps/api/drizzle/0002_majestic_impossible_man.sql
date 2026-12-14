ALTER TABLE "activities" DROP CONSTRAINT "activities_entity_id_entities_id_fk";
--> statement-breakpoint
DROP INDEX "activities_filter_idx";--> statement-breakpoint
DROP INDEX "activities_unique_visit_idx";--> statement-breakpoint
ALTER TABLE "activities" ALTER COLUMN "entity_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_entity_id_entities_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_entity_idx" ON "activities" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "activities_filter_idx" ON "activities" USING btree ("status","visit_date");--> statement-breakpoint
CREATE UNIQUE INDEX "activities_unique_visit_idx" ON "activities" USING btree ("sales_id","entity_id","visit_date");--> statement-breakpoint
ALTER TABLE "activities" DROP COLUMN "entity_name";--> statement-breakpoint
ALTER TABLE "activities" DROP COLUMN "entity_type";--> statement-breakpoint
ALTER TABLE "activities" DROP COLUMN "entity_region";--> statement-breakpoint
ALTER TABLE "activities" DROP COLUMN "segment";
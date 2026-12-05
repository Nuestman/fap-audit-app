CREATE TABLE "pin_reminder" (
  "id" serial PRIMARY KEY NOT NULL,
  "staff_id" integer NOT NULL,
  "expiry_year" integer NOT NULL,
  "days_before" integer NOT NULL,
  "sent_to" text NOT NULL,
  "sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pin_reminder" ADD CONSTRAINT "pin_reminder_staff_id_fap_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."fap_staff"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "pin_reminder_staff_year_days" ON "pin_reminder" USING btree ("staff_id","expiry_year","days_before");

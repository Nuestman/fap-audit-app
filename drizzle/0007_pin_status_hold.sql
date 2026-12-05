ALTER TYPE "pin_status" ADD VALUE IF NOT EXISTS 'in_progress';
--> statement-breakpoint
ALTER TYPE "pin_status" ADD VALUE IF NOT EXISTS 'blocked';
--> statement-breakpoint
ALTER TYPE "pin_status" ADD VALUE IF NOT EXISTS 'suspended';

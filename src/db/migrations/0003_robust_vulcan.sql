CREATE TYPE "public"."audit_action" AS ENUM('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'MOVE', 'ACCESS', 'EXPORT', 'IMPORT', 'RESTORE');--> statement-breakpoint
CREATE TYPE "public"."audit_entity" AS ENUM('item', 'category', 'location', 'user', 'session', 'file');--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"action" "audit_action" NOT NULL,
	"entity_type" "audit_entity" NOT NULL,
	"entity_id" bigint,
	"old_data" jsonb,
	"new_data" jsonb,
	"description" text,
	"user_id" text,
	"user_name" varchar(255),
	"user_email" varchar(255),
	"ip_address" varchar(45),
	"user_agent" text,
	"session_id" text,
	"request_method" varchar(10),
	"request_path" text,
	"request_id" varchar(100),
	"success" boolean DEFAULT true NOT NULL,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "audit_entity_idx" ON "audit_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_user_idx" ON "audit_log" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "audit_action_idx" ON "audit_log" USING btree ("action");--> statement-breakpoint
CREATE INDEX "audit_created_at_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_ip_idx" ON "audit_log" USING btree ("ip_address");--> statement-breakpoint
CREATE INDEX "audit_success_idx" ON "audit_log" USING btree ("success");
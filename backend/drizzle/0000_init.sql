CREATE TYPE "public"."booking_status" AS ENUM('confirmed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."event_category" AS ENUM('concert', 'conference', 'sports', 'theatre', 'comedy', 'festival', 'workshop');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('customer', 'admin');--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"tickets" integer NOT NULL,
	"unit_price_snapshot" numeric(10, 2) NOT NULL,
	"total_price" numeric(16, 2) NOT NULL,
	"status" "booking_status" DEFAULT 'confirmed' NOT NULL,
	"idempotency_key" text,
	"booked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"cancelled_at" timestamp with time zone,
	CONSTRAINT "bookings_tickets_positive" CHECK ("bookings"."tickets" > 0),
	CONSTRAINT "bookings_unit_price_non_negative" CHECK ("bookings"."unit_price_snapshot" >= 0),
	CONSTRAINT "bookings_total_matches" CHECK ("bookings"."total_price" = "bookings"."unit_price_snapshot" * "bookings"."tickets"),
	CONSTRAINT "bookings_cancelled_at_matches_status" CHECK (("bookings"."status" = 'cancelled') = ("bookings"."cancelled_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_code" text NOT NULL,
	"name" text NOT NULL,
	"venue" text NOT NULL,
	"category" "event_category" NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"event_date" timestamp with time zone NOT NULL,
	"ticket_price" numeric(10, 2) NOT NULL,
	"total_seats" integer NOT NULL,
	"available_seats" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_event_code_unique" UNIQUE("event_code"),
	CONSTRAINT "events_code_uppercase" CHECK ("events"."event_code" = upper("events"."event_code")),
	CONSTRAINT "events_price_non_negative" CHECK ("events"."ticket_price" >= 0),
	CONSTRAINT "events_total_seats_non_negative" CHECK ("events"."total_seats" >= 0),
	CONSTRAINT "events_available_seats_non_negative" CHECK ("events"."available_seats" >= 0),
	CONSTRAINT "events_available_within_total" CHECK ("events"."available_seats" <= "events"."total_seats")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"role" "user_role" DEFAULT 'customer' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bookings_user_booked_idx" ON "bookings" USING btree ("user_id","booked_at");--> statement-breakpoint
CREATE INDEX "bookings_event_idx" ON "bookings" USING btree ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_user_idempotency_key" ON "bookings" USING btree ("user_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "events_event_date_idx" ON "events" USING btree ("event_date");--> statement-breakpoint
CREATE INDEX "events_category_date_idx" ON "events" USING btree ("category","event_date");--> statement-breakpoint
CREATE INDEX "events_ticket_price_idx" ON "events" USING btree ("ticket_price");
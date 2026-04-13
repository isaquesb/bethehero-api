CREATE TABLE "bth_incident" (
	"id" serial PRIMARY KEY NOT NULL,
	"ong_id" varchar(8) NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" varchar(1000) NOT NULL,
	"value" numeric(15, 2) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bth_ong" (
	"id" varchar(8) PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL,
	"cellphone" varchar(15) NOT NULL,
	"city" varchar(50) NOT NULL,
	"uf" char(2) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bth_incident" ADD CONSTRAINT "bth_incident_ong_id_bth_ong_id_fk" FOREIGN KEY ("ong_id") REFERENCES "public"."bth_ong"("id") ON DELETE no action ON UPDATE no action;
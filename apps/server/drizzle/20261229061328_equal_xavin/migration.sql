CREATE SCHEMA "xiaomupos";
--> statement-breakpoint
CREATE TYPE "xiaomupos"."account_type" AS ENUM('admin', 'cashier');--> statement-breakpoint
CREATE TYPE "xiaomupos"."client_type" AS ENUM('admin', 'pos');--> statement-breakpoint
CREATE TABLE "xiaomupos"."users" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "xiaomupos"."users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"username" varchar(50) NOT NULL CONSTRAINT "users_username_key" UNIQUE,
	"password_hash" text NOT NULL,
	"name" varchar(50) NOT NULL,
	"account_type" "xiaomupos"."account_type" NOT NULL,
	"is_super_admin" boolean DEFAULT false NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "super_admin_must_be_admin_check" CHECK (NOT "is_super_admin" OR "account_type" = 'admin'),
	CONSTRAINT "super_admin_must_be_enabled_check" CHECK (NOT "is_super_admin" OR "enabled" = true)
);
--> statement-breakpoint
CREATE TABLE "xiaomupos"."sessions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "xiaomupos"."sessions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"token_hash" text NOT NULL UNIQUE,
	"client_type" "xiaomupos"."client_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "xiaomupos"."store_profile" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"name" varchar(100) NOT NULL,
	"address" varchar(255),
	"phone" varchar(32),
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "store_profile_singleton" CHECK ("id" = 1),
	CONSTRAINT "store_profile_name_not_blank" CHECK (btrim("name") <> '')
);
--> statement-breakpoint
CREATE TABLE "xiaomupos"."permissions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "xiaomupos"."permissions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(50) NOT NULL,
	"code" varchar(50) NOT NULL UNIQUE,
	"account_type" "xiaomupos"."account_type" NOT NULL,
	"module" varchar(50) NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "xiaomupos"."roles" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "xiaomupos"."roles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(50) NOT NULL,
	"account_type" "xiaomupos"."account_type" NOT NULL,
	"description" text,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "xiaomupos"."role_permission" (
	"role_id" integer,
	"permission_id" integer,
	CONSTRAINT "role_permission_pkey" PRIMARY KEY("role_id","permission_id")
);
--> statement-breakpoint
CREATE TABLE "xiaomupos"."user_role" (
	"user_id" integer,
	"role_id" integer,
	CONSTRAINT "user_role_pkey" PRIMARY KEY("user_id","role_id")
);
--> statement-breakpoint
CREATE TABLE "xiaomupos"."product_category" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "xiaomupos"."product_category_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(50) NOT NULL,
	"parent_id" integer,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_category_unique_name" UNIQUE NULLS NOT DISTINCT("parent_id","name"),
	CONSTRAINT "product_category_parent_not_self" CHECK ("parent_id" <> "id")
);
--> statement-breakpoint
CREATE TABLE "xiaomupos"."product" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "xiaomupos"."product_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" varchar(32) NOT NULL UNIQUE,
	"barcode" varchar(64) UNIQUE,
	"name" varchar(100) NOT NULL,
	"category_id" integer,
	"specification" varchar(100),
	"unit" varchar(20) NOT NULL,
	"sale_price" numeric(12,2) NOT NULL,
	"last_purchase_price" numeric(12,2),
	"track_inventory" boolean DEFAULT true NOT NULL,
	"min_stock" numeric(14,3),
	"enabled" boolean DEFAULT true NOT NULL,
	"remark" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_sale_price_non_negative" CHECK ("sale_price" >= 0),
	CONSTRAINT "product_last_purchase_price_non_negative" CHECK ("last_purchase_price" >= 0),
	CONSTRAINT "product_min_stock_non_negative" CHECK ("min_stock" >= 0)
);
--> statement-breakpoint
CREATE TABLE "xiaomupos"."product_inventories" (
	"product_id" integer PRIMARY KEY,
	"quantity" numeric(14,3) DEFAULT '0.000' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "unique_super_admin_idx" ON "xiaomupos"."users" ("is_super_admin") WHERE "is_super_admin" = true;--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "xiaomupos"."sessions" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_role_account_type_name_idx" ON "xiaomupos"."roles" ("account_type","name");--> statement-breakpoint
CREATE INDEX "role_permission_permission_id_idx" ON "xiaomupos"."role_permission" ("permission_id");--> statement-breakpoint
CREATE INDEX "user_role_role_id_idx" ON "xiaomupos"."user_role" ("role_id");--> statement-breakpoint
CREATE INDEX "product_category_id_idx" ON "xiaomupos"."product" ("category_id");--> statement-breakpoint
ALTER TABLE "xiaomupos"."sessions" ADD CONSTRAINT "sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "xiaomupos"."users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "xiaomupos"."role_permission" ADD CONSTRAINT "role_permission_role_id_roles_id_fkey" FOREIGN KEY ("role_id") REFERENCES "xiaomupos"."roles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "xiaomupos"."role_permission" ADD CONSTRAINT "role_permission_permission_id_permissions_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "xiaomupos"."permissions"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "xiaomupos"."user_role" ADD CONSTRAINT "user_role_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "xiaomupos"."users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "xiaomupos"."user_role" ADD CONSTRAINT "user_role_role_id_roles_id_fkey" FOREIGN KEY ("role_id") REFERENCES "xiaomupos"."roles"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "xiaomupos"."product_category" ADD CONSTRAINT "product_category_parent_id_product_category_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "xiaomupos"."product_category"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "xiaomupos"."product" ADD CONSTRAINT "product_category_id_product_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "xiaomupos"."product_category"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "xiaomupos"."product_inventories" ADD CONSTRAINT "product_inventories_product_id_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "xiaomupos"."product"("id") ON DELETE CASCADE;
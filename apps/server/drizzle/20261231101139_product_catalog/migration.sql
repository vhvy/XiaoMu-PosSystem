-- 在同一迁移事务内锁定旧表，校验通过后才转换编码。条码保持原样。
DO $$
BEGIN
  LOCK TABLE "xiaomupos"."product" IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT FROM "xiaomupos"."product" WHERE "code" !~ '^[0-9]+$') THEN
    RAISE EXCEPTION '历史商品编码含非数字或空值，请先核对编码映射';
  END IF;
  IF EXISTS (SELECT FROM "xiaomupos"."product" WHERE "code"::numeric NOT BETWEEN 1000 AND 2147483647) THEN
    RAISE EXCEPTION '历史商品编码超出 1000 至 2147483647 范围，请先核对编码映射';
  END IF;
  IF EXISTS (SELECT FROM "xiaomupos"."product" GROUP BY "code"::integer HAVING count(*) > 1) THEN
    RAISE EXCEPTION '历史商品编码转为整数后重复，请先核对编码映射';
  END IF;
  IF EXISTS (SELECT FROM "xiaomupos"."product" WHERE "code"::integer = 2147483647) THEN
    RAISE EXCEPTION '历史商品编码已达整数上限，无法继续分配，请先核对编码映射';
  END IF;
END $$;
--> statement-breakpoint
CREATE SEQUENCE "xiaomupos"."product_plu_seq" INCREMENT BY 1 MINVALUE 10000 MAXVALUE 99999 START WITH 10000 CACHE 1;--> statement-breakpoint
ALTER TABLE "xiaomupos"."product" ADD COLUMN "is_weighted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "xiaomupos"."product" ADD COLUMN "plu" integer;--> statement-breakpoint
ALTER TABLE "xiaomupos"."product" ALTER COLUMN "code" SET DATA TYPE integer USING "code"::integer;--> statement-breakpoint
ALTER TABLE "xiaomupos"."product" ALTER COLUMN "code" ADD GENERATED ALWAYS AS IDENTITY (sequence name "xiaomupos"."product_code_seq" INCREMENT BY 1 MINVALUE 1000 MAXVALUE 2147483647 START WITH 1000 CACHE 1);--> statement-breakpoint
-- 空表首次取 1000，已有档案从最大编码的下一号开始。
SELECT setval('xiaomupos.product_code_seq', COALESCE(max("code"), 1000), max("code") IS NOT NULL)
FROM "xiaomupos"."product";--> statement-breakpoint
ALTER TABLE "xiaomupos"."product" ADD CONSTRAINT "product_plu_key" UNIQUE("plu");--> statement-breakpoint
ALTER TABLE "xiaomupos"."product" ADD CONSTRAINT "product_plu_range" CHECK ("plu" BETWEEN 10000 AND 99999);--> statement-breakpoint
ALTER TABLE "xiaomupos"."product" ADD CONSTRAINT "product_weighted_requires_plu" CHECK (NOT "is_weighted" OR "plu" IS NOT NULL);

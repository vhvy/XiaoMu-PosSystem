-- 仅用于已有 role_type 的旧库，部署新版服务前手动执行一次。
BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TYPE "xiaomupos"."role_type" RENAME TO "account_type";
ALTER TABLE "xiaomupos"."users" RENAME COLUMN "role_type" TO "account_type";

COMMIT;

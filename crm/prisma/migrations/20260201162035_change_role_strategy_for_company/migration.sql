/*
  Warnings:

  - You are about to drop the column `owner_id` on the `company` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "company" DROP CONSTRAINT "company_owner_id_fkey";

-- DropIndex
DROP INDEX "company_owner_id_idx";

-- AlterTable
ALTER TABLE "company" DROP COLUMN "owner_id";

-- AlterTable
ALTER TABLE "company_member" ADD COLUMN     "is_owner" BOOLEAN NOT NULL DEFAULT false;

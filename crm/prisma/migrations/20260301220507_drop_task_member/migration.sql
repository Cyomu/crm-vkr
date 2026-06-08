/*
  Warnings:

  - You are about to drop the `task_member` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "task_member" DROP CONSTRAINT "task_member_task_id_fkey";

-- DropForeignKey
ALTER TABLE "task_member" DROP CONSTRAINT "task_member_user_id_fkey";

-- DropTable
DROP TABLE "task_member";

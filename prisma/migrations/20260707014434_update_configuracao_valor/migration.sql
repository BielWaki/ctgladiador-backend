/*
  Warnings:

  - A unique constraint covering the columns `[plano,modalidade,professorId]` on the table `ConfiguracaoValor` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `modalidade` to the `ConfiguracaoValor` table without a default value. This is not possible if the table is not empty.
  - Added the required column `professorId` to the `ConfiguracaoValor` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "ConfiguracaoValor_plano_key";

-- AlterTable
ALTER TABLE "ConfiguracaoValor" ADD COLUMN     "modalidade" "Modalidade" NOT NULL,
ADD COLUMN     "professorId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracaoValor_plano_modalidade_professorId_key" ON "ConfiguracaoValor"("plano", "modalidade", "professorId");

-- AddForeignKey
ALTER TABLE "ConfiguracaoValor" ADD CONSTRAINT "ConfiguracaoValor_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "Professor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

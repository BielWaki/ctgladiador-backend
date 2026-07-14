-- AlterTable
ALTER TABLE "Turma" ADD COLUMN     "valorMensalidade" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "ConfiguracaoValor" (
    "id" TEXT NOT NULL,
    "plano" "TipoPlano" NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "ConfiguracaoValor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracaoValor_plano_key" ON "ConfiguracaoValor"("plano");

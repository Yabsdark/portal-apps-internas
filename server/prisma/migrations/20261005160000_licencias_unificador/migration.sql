-- CreateTable
CREATE TABLE "LicenciaUnificador" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "machineCode" TEXT NOT NULL,
    "licensee" TEXT NOT NULL DEFAULT '',
    "days" INTEGER NOT NULL DEFAULT 30,
    "token" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'pendiente',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "issuedAt" DATETIME,
    CONSTRAINT "LicenciaUnificador_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "LicenciaUnificador_userId_createdAt_idx" ON "LicenciaUnificador"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "LicenciaUnificador_machineCode_idx" ON "LicenciaUnificador"("machineCode");

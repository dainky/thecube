-- CreateTable
CREATE TABLE "GameState" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "currentLayer" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GameState_pkey" PRIMARY KEY ("id")
);

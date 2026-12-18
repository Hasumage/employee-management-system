CREATE TABLE "Department" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "Department_name_key" ON "Department"("name");
INSERT INTO "Department" ("name")
SELECT DISTINCT "department" FROM "Employee" WHERE TRIM("department") <> '';

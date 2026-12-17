-- SPEC-043 / ADR-0029: a place's other names, one per line, searched like
-- its title. Nullable, no default: every existing place starts with none.

-- AlterTable
ALTER TABLE "zone" ADD COLUMN     "searchAliases" TEXT;

-- SPEC-041 / ADR-0029: a record's other names, one per line, searched like
-- its name. Nullable, no default: every existing row starts with none.

-- AlterTable
ALTER TABLE "deities" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhAdversary" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhAncestry" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhArmor" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhClass" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhCommunity" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhDomain" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhDomainCard" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhEnvironment" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhLoot" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhSubclass" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "dhWeapon" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "faction" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "magicitems" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "npc" ADD COLUMN     "searchAliases" TEXT;

-- AlterTable
ALTER TABLE "spells" ADD COLUMN     "searchAliases" TEXT;

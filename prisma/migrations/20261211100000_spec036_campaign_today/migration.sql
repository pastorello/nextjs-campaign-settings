-- SPEC-036: the campaign's current hour, temperature, environment and
-- weather re-roll count. Every existing campaign takes the defaults: no
-- hour, a normal temperature on the plains, the first weather roll.
ALTER TABLE "campaign" ADD COLUMN     "currentHour" INTEGER,
ADD COLUMN     "environment" TEXT NOT NULL DEFAULT 'plains',
ADD COLUMN     "temperature" TEXT NOT NULL DEFAULT 'normal',
ADD COLUMN     "weatherSeed" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "campaign" ADD CONSTRAINT "campaign_currentHour_check"
  CHECK ("currentHour" IS NULL OR ("currentHour" >= 0 AND "currentHour" <= 23));
ALTER TABLE "campaign" ADD CONSTRAINT "campaign_weatherSeed_check"
  CHECK ("weatherSeed" >= 0);

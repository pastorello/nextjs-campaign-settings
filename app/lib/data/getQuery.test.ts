import { describe, expect, it } from "vitest";

import getQuery from "./getQuery";
import SpellMetaField from "../definitions/enums/spells/SpellMetaField";
import { DEFAULT_ITEMS_PER_PAGE } from "../config/constants";

// getQuery is the metadata layer's payoff: one pure function from
// (searchParams, enabledMeta) to a Prisma query. It is the single place where a
// wrong field type silently produces a filter that stops filtering, so it is
// worth covering exhaustively — and it needs no database to do so.
describe("getQuery", () => {
  describe("free-text search", () => {
    it("builds a case-insensitive contains filter on name", () => {
      const { where } = getQuery({ query: "fuoco" }, []);

      expect(where).toEqual({
        name: { contains: "fuoco", mode: "insensitive" },
      });
    });

    it("omits the filter entirely when query is absent", () => {
      const { where } = getQuery({}, []);

      expect(where).toEqual({});
    });

    it("omits the filter when query is an empty string", () => {
      const { where } = getQuery({ query: "" }, []);

      expect(where).not.toHaveProperty("name");
    });
  });

  describe("metadata-driven filters", () => {
    it("uses equality for an integer field", () => {
      const { where } = getQuery({ level: "3" }, [SpellMetaField.level]);

      expect(where).toEqual({ level: 3 });
    });

    it("uses hasSome for an array field", () => {
      const { where } = getQuery({ circle: "2" }, [SpellMetaField.circle]);

      expect(where).toEqual({ circle: { hasSome: [2] } });
    });

    // TD-171: `?classes=abc` used to throw out of the Zod transform and
    // render the error page.
    it("drops an array field whose value is not JSON", () => {
      const { where } = getQuery({ circle: "abc" }, [SpellMetaField.circle]);

      expect(where).toEqual({});
    });

    it("ignores a field that is not in enabledMeta", () => {
      const { where } = getQuery({ level: "3" }, []);

      expect(where).toEqual({});
    });

    it("drops a value that fails its field-type validator", () => {
      // paramValidator for integers requires Number(value) >= 0.
      const { where } = getQuery({ level: "-1" }, [SpellMetaField.level]);

      expect(where).not.toHaveProperty("level");
    });

    it("keeps a boolean field only when it is truthy", () => {
      const enabled = [SpellMetaField.ritual];

      expect(getQuery({ ritual: "true" }, enabled).where).toEqual({
        ritual: true,
      });
      expect(getQuery({ ritual: "false" }, enabled).where).not.toHaveProperty(
        "ritual"
      );
    });

    it("combines free-text search with a field filter", () => {
      const { where } = getQuery({ query: "palla", level: "3" }, [
        SpellMetaField.level,
      ]);

      expect(where).toEqual({
        name: { contains: "palla", mode: "insensitive" },
        level: 3,
      });
    });
  });

  // SPEC-041 T3: on a page whose records carry aliases, the free text matches
  // the name or an alias; on every other page it is the name, exactly as
  // before. The `name` half is the literal TD-19 nearly broke, so both
  // shapes are pinned whole.
  describe("search aliases", () => {
    const contains = { contains: "fireball", mode: "insensitive" };

    it("matches the name or the aliases when the page has them", () => {
      const { where } = getQuery({ query: "fireball" }, [], {
        searchAliases: true,
      });

      expect(where).toEqual({
        AND: [{ OR: [{ name: contains }, { searchAliases: contains }] }],
      });
    });

    it("matches the name alone when the page has no aliases", () => {
      expect(getQuery({ query: "fireball" }, []).where).toEqual({
        name: contains,
      });
      expect(
        getQuery({ query: "fireball" }, [], { searchAliases: false }).where
      ).toEqual({ name: contains });
    });

    it("adds no alias clause when there is no search term", () => {
      expect(getQuery({}, [], { searchAliases: true }).where).toEqual({});
      expect(
        getQuery({ query: "" }, [], { searchAliases: true }).where
      ).toEqual({});
    });

    it("keeps the field filters beside the alias clause", () => {
      const { where } = getQuery(
        { query: "fireball", level: "3" },
        [SpellMetaField.level],
        { searchAliases: true }
      );

      expect(where).toEqual({
        AND: [{ OR: [{ name: contains }, { searchAliases: contains }] }],
        level: 3,
      });
    });

    it("is not a URL filter: a searchAliases param filters nothing", () => {
      const { where } = getQuery({ searchAliases: "Fireball" }, [], {
        searchAliases: true,
      });

      expect(where).toEqual({});
    });
  });

  // One record through the same reader as its list (SPEC-033 T1): `id` is
  // in no page's `queryFields`, yet every domain's table has one.
  describe("one record by id", () => {
    it("filters by id on any page, whatever enabledMeta says", () => {
      expect(getQuery({ id: "7" }, []).where).toEqual({ id: 7 });
    });

    it("combines with the other filters", () => {
      const { where } = getQuery({ id: "7", [SpellMetaField.level]: "3" }, [
        SpellMetaField.level,
      ]);

      expect(where).toEqual({ id: 7, [SpellMetaField.level]: 3 });
    });

    it("drops an id that is not a whole number", () => {
      expect(getQuery({ id: "seven" }, []).where).toEqual({});
      expect(getQuery({ id: "-1" }, []).where).toEqual({});
      expect(getQuery({ id: "7.5" }, []).where).toEqual({});
    });
  });

  describe("pagination", () => {
    it("takes the default page size and skips nothing on page 1", () => {
      const { skip, take } = getQuery({}, []);

      expect(take).toBe(DEFAULT_ITEMS_PER_PAGE);
      expect(skip).toBe(0);
    });

    it("computes skip from the page number", () => {
      expect(getQuery({ page: "3" }, []).skip).toBe(DEFAULT_ITEMS_PER_PAGE * 2);
    });

    it("honours an explicit page size", () => {
      const { skip, take } = getQuery({ page: "2" }, [], { itemsPerPage: 10 });

      expect(take).toBe(10);
      expect(skip).toBe(10);
    });

    it("treats a page below 1 as page 1", () => {
      expect(getQuery({ page: "0" }, []).skip).toBe(0);
      expect(getQuery({ page: "-5" }, []).skip).toBe(0);
    });

    it("treats an unparseable page as page 1", () => {
      expect(getQuery({ page: "banana" }, []).skip).toBe(0);
    });
  });

  describe("ordering", () => {
    it("falls back to ascending name", () => {
      expect(getQuery({}, []).orderBy).toEqual([
        { name: "asc" },
        { id: "asc" },
      ]);
    });

    it("orders name descending when sort is desc", () => {
      expect(getQuery({ sort: "desc" }, []).orderBy).toEqual([
        { name: "desc" },
        { id: "asc" },
      ]);
    });

    it("ignores an unrecognised sort direction", () => {
      expect(getQuery({ sort: "sideways" }, []).orderBy).toEqual([
        { name: "asc" },
        { id: "asc" },
      ]);
    });

    it("puts explicit sortFields before the name fallback", () => {
      const { orderBy } = getQuery(
        { sortFields: JSON.stringify({ level: "desc" }) },
        []
      );

      expect(orderBy).toEqual([
        { level: "desc" },
        { name: "asc" },
        { id: "asc" },
      ]);
    });

    // TD-171: `sortFields` comes from the URL, so it is untrusted input.
    it.each([
      ["malformed JSON", "x"],
      ["an object direction", '{"sceneCreatures":{"_count":"desc"}}'],
      ["an unknown direction", '{"level":"sideways"}'],
      ["an undeclared field", '{"secretColumn":"asc"}'],
      ["an inherited key", '{"constructor":"asc"}'],
      ["a JSON string", '"level"'],
      ["a JSON array", '["level"]'],
    ])("falls back to the default order on %s", (_, sortFields) => {
      expect(getQuery({ sortFields }, []).orderBy).toEqual([
        { name: "asc" },
        { id: "asc" },
      ]);
    });

    it("keeps the valid terms beside an invalid one", () => {
      const { orderBy } = getQuery(
        { sortFields: '{"level":"desc","bogus":"asc"}' },
        []
      );

      expect(orderBy).toEqual([
        { level: "desc" },
        { name: "asc" },
        { id: "asc" },
      ]);
    });

    // Two records may share a name (two NPCs called "Guard"). Ordered by name
    // alone, Postgres may return them in either order on each query, so a
    // page boundary between them can show one twice and skip the other — on
    // the list pages, and in an export that reads every page (SPEC-033 T1).
    it("breaks ties by id, last, so every page boundary is stable", () => {
      const { orderBy } = getQuery({ sort: "desc" }, []);

      expect(orderBy.at(-1)).toEqual({ id: "asc" });
    });
  });
});

# ADR-0024: `fflate` writes and reads the setting archive

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Maintainer (DM), 2026-12-16
- **Related:** [SPEC-033](../specs/033-export.md) §5 and §9 (T3, T4), [ADR-0017](./0017-record-images.md), [ADR-0008](./0008-map-image-storage.md)

## Context

SPEC-033 exports the whole setting as one zip (Markdown, `data/*.json`, every map and record image) and imports that same zip back. The app has no zip code today. Two jobs, then, on one format:

- **Writing** (T3): a route handler builds the archive for the DM. A real setting is thousands of rows and a few dozen images; the images are already re-encoded WebP (ADR-0017) or the DM's map uploads (ADR-0008), so they barely compress.
- **Reading** (T4): the import reads a **user-supplied** zip. The spec requires that entries be read by exact expected name and never extracted to disk, and that entry count, per-entry size and total uncompressed size be capped **before** anything is decompressed (zip bombs, §5 edge cases).

Constraints: one maintainer, a dependency list kept short on purpose, a Node runtime for route handlers and Server Actions, and Vitest tests that should be able to build and open an archive in memory.

## Decision

We will use **`fflate`** (pure JavaScript, no dependencies, MIT) for both directions: `zipSync`/`zip` to write the archive in memory, and `unzip`/`Unzip` with a per-entry filter to read it, which sees each entry's name and declared sizes before decompressing it.

## Alternatives considered

### `archiver`

The most used Node zip writer. It streams, so a very large archive never sits whole in memory, and it handles files from disk directly. Not chosen: it only **writes**, so the import would need a second library (`yauzl` or `unzipper`) with its own API and its own security record, for the half of the feature that handles untrusted input; and it brings nine runtime dependencies (`async`, `readable-stream`, `zip-stream`, `tar-stream`, …) for one route. Its streaming advantage is small here: a setting's images are a few megabytes, not gigabytes.

### `archiver` for export plus `yauzl` for import

Covers both jobs with two mature libraries. Not chosen for the reasons above: two APIs and two dependency trees where one library does both, and the format would be written and read by different code with no shared assumptions.

### `jszip`

Reads and writes, in one API. Not chosen: larger and slower than `fflate`, and its reader inflates entries through its own object model, which makes "check the declared size before decompressing" less direct than `fflate`'s filter callback.

## Consequences

**Positive**

- One small dependency, no transitive ones (it was already in the lockfile as a transitive dependency).
- The writer and the reader share one library, so the archive's layout is produced and consumed by the same code paths in tests.
- The reader can refuse an entry by name or declared size before inflating a byte, which is what SPEC-033's zip-bomb rule needs.

**Negative**

- The archive is built in memory. Acceptable at a setting's size (images are already compressed and small); if an export ever grows to hundreds of megabytes, switch the writer to `fflate`'s streaming `Zip` class rather than to another library.
- A zip's declared sizes can lie. The reader caps the bytes it actually inflates as well as the declared ones (T4).

**Neutral / follow-up work**

- T4 (`readSettingArchive`) uses `fflate`'s reader with the caps above.

## Revisit when

An export no longer fits comfortably in memory, or `fflate` stops being maintained.

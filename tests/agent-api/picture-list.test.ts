// The agent API holds the records a changeset puts to the project's picture list, as the site holds every record
// (lib/agent-api/validation.ts): a picture the list lacks is refused at validation, and so at submit and publish, even
// when the changeset uploads it, since the API cannot add to the list and the site would refuse the record once
// published. A project with no list is not held to one.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pictureListOf } from "@/lib/agent-api/validation";
import { formatMediaManifest } from "@/lib/content/sources/media-manifest";
import { manifestEntry } from "../content/fixtures";
import { API, createHarness, EXISTING_PHOTO, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "./harness";
import { pngFile } from "./media-files";

const HERO = "media/brand-z/brand-z-collection-1/hero.png";
const HERO_BYTES = pngFile(64, 48);

let harness: Harness;
let id = "";
const content = (path: string): string => `${API}/changesets/${id}/content/${path}`;

beforeEach(async () => {
  harness = await createHarness();
  id = await newChangesetIn(harness, "A collection and its photograph");
});

afterEach(() => harness.cleanup());

/** The project's picture list, naming these files of public/media with their bytes. */
function writeList(files: Readonly<Record<string, Uint8Array>>): void {
  mkdirSync(join(harness.root, "generated"), { recursive: true });
  const entries = Object.entries(files)
    .map(([path, bytes]) => manifestEntry(`/${path}`, bytes))
    .sort((a, b) => (a.path < b.path ? -1 : 1));
  writeFileSync(join(harness.root, "generated", "media-manifest.json"), formatMediaManifest({ files: entries }));
}

/** A collection of a new brand whose card and hero are the photograph the changeset uploads. */
async function putCollectionWithItsPhotograph(): Promise<void> {
  await harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: HERO_BYTES, type: "image/png" });
  await harness.call("PUT", content("brands/brand-z.json"), { json: placeholderBrand("brand-z") });
  await harness.call("PUT", content("collections/brand-z-collection-1.json"), {
    json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }),
  });
}

describe("a changeset's records, held to the picture list", () => {
  it("are refused when they name a picture the list lacks, even one the changeset uploads, and the submit is refused too", async () => {
    writeList({ [EXISTING_PHOTO]: pngFile(40, 30) });
    await putCollectionWithItsPhotograph();
    const reply = await harness.call("POST", `${API}/changesets/${id}/validate`);
    expect(reply.body?.data.ok).toBe(false);
    const message = `/${HERO} is not a file in the picture list (generated/media-manifest.json): the site refuses a record naming a picture its list lacks, and the API cannot add to the list: a new picture reaches the site through an import (npm run media:manifest; docs/agent-api.md, Pictures)`;
    expect(reply.body?.data.problems).toEqual([
      { file: "collections/brand-z-collection-1.json", path: "media.card.src", rule: "rule-4", message },
      { file: "collections/brand-z-collection-1.json", path: "media.hero.src", rule: "rule-4", message },
    ]);
    const submitted = await harness.call("POST", `${API}/changesets/${id}/submit`);
    expect(submitted.status).toBe(422);
    expect(submitted.body?.error?.code).toBe("invalid_changeset");
  });

  it("pass when the list names the picture, or when they name a picture already listed", async () => {
    writeList({ [EXISTING_PHOTO]: pngFile(40, 30), [HERO]: HERO_BYTES });
    await putCollectionWithItsPhotograph();
    expect((await harness.call("POST", `${API}/changesets/${id}/validate`)).body?.data).toMatchObject({ ok: true, problems: [] });
    await harness.call("PUT", content("collections/brand-z-collection-1.json"), {
      json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${EXISTING_PHOTO}`, width: 40, height: 30 }),
    });
    expect((await harness.call("POST", `${API}/changesets/${id}/validate`)).body?.data).toMatchObject({ ok: true, problems: [] });
  });

  it("are not held to a list the project does not have", async () => {
    await putCollectionWithItsPhotograph();
    expect((await harness.call("POST", `${API}/changesets/${id}/validate`)).body?.data).toMatchObject({ ok: true, problems: [] });
  });

  it("are told once about a picture that is nowhere: the site's own check names it, and the list's adds nothing", async () => {
    writeList({ [EXISTING_PHOTO]: pngFile(40, 30) });
    await harness.call("PUT", content("brands/brand-z.json"), { json: placeholderBrand("brand-z") });
    await harness.call("PUT", content("collections/brand-z-collection-1.json"), {
      json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }),
    });
    const problems = (await harness.call("POST", `${API}/changesets/${id}/validate`)).body?.data.problems as { path: string; message: string }[];
    expect(problems.filter((each) => each.path === "media.card.src").map((each) => each.message)).toEqual([`/${HERO} is not a file under public/`]);
  });

  it("are held to the list beside the project's content/", () => {
    expect(pictureListOf(join("/srv", "afoideli", "releases", "r1", "content"))).toBe(join("/srv", "afoideli", "releases", "r1", "generated", "media-manifest.json"));
  });
});

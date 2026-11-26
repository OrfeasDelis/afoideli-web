// Clears the image rights of the makers' records on the owner's statement (OWNER_RIGHTS_STATEMENT,
// scripts/lib/rights.ts): every brand, collection and product record that is not a placeholder has each image with a
// file under review moved to cleared, naming the statement. Home, showroom and other page records are not touched: the
// statement covers the makers' photographs and logos only. No status changes. Prints the files rewritten.
//
// Usage: node scripts/clear-image-rights.ts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { clearImageRights, OWNER_RIGHTS_STATEMENT } from "./lib/rights.ts";

const ROOT = join(import.meta.dirname, "..");
const FOLDERS = ["brands", "collections", "products"] as const;

/** Rewrites each record whose images change; returns the files rewritten, relative to the repository. */
export function clearRecords(root = ROOT): readonly string[] {
  return FOLDERS.flatMap((folder) =>
    readdirSync(join(root, "content", folder))
      .filter((name) => name.endsWith(".json"))
      .sort()
      .flatMap((name) => {
        const file = join(root, "content", folder, name);
        const before = readFileSync(file, "utf8");
        const record = JSON.parse(before) as { readonly status?: string };
        if (record.status === "placeholder") return [];
        const after = `${JSON.stringify(clearImageRights(record, OWNER_RIGHTS_STATEMENT), null, 2)}\n`;
        if (after === before) return [];
        writeFileSync(file, after, "utf8");
        return [`content/${folder}/${name}`];
      }),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = clearRecords();
  console.log(`clear-image-rights: ${files.length} records rewritten`);
}

import fs from "node:fs";
import type {
  ApiId,
  StrapiSchemas,
  GetStrapiEntry,
  GetStrapiEntryOpts,
} from "./schemas";
import { config } from "../env/env.server";

let content: StrapiSchemas | undefined;

const NO_VALID_FILE =
  "No valid content.json found while using 'CMS=FILE'.\nEither run 'pnpm run build:localContent' or try another CMS source";
export const getStrapiEntryFromFile: GetStrapiEntry = async <T extends ApiId>(
  opts: GetStrapiEntryOpts<T>,
) => {
  if (!content) {
    try {
      const filePath = config().CONTENT_FILE_PATH;
      const fileContent = fs.readFileSync(filePath, { encoding: "utf-8" });
      content = JSON.parse(fileContent);
    } catch (error) {
      throw new Error(NO_VALID_FILE, { cause: error });
    }
  }

  // Code deploys reuse the last content.json, which may predate Form Pages
  const entries: StrapiSchemas[ApiId] | undefined =
    content?.[opts.apiId] ?? (opts.apiId === "flow-pages" ? [] : undefined);
  if (!entries) {
    throw new Error(NO_VALID_FILE, {
      cause: `content[opts.apiId] is not defined`,
    });
  }

  const contentItems = [...entries].filter(
    (content) =>
      !opts.filters ||
      opts.filters.every(({ field, value, nestedField }) => {
        const relevantField = (content as Record<string, unknown>)[field];
        if (!nestedField) {
          return Array.isArray(value)
            ? value.includes(relevantField as string)
            : relevantField === value;
        }

        // A relation is a list of entries or a single entry
        const relatedItems = Array.isArray(relevantField)
          ? relevantField
          : [relevantField];
        return relatedItems.some(
          (nestedItem) =>
            typeof nestedItem === "object" &&
            nestedItem !== null &&
            (nestedItem as Record<string, unknown>)[nestedField] === value,
        );
      }),
  );
  if (opts.locale === "*") return contentItems as StrapiSchemas[T];

  return contentItems.filter(
    (item) => "locale" in item && item.locale == opts.locale,
  ) as StrapiSchemas[T];
};

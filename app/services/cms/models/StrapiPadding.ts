import { z } from "zod";
import { omitNull } from "~/util/omitNull";

export const strapiPaddingOptions = ["auto", "0"] as const;

// Old values stay readable as "auto" until every environment has migrated content
export const StrapiPaddingOptionalSchema = z
  .enum([...strapiPaddingOptions, "40", "80"])
  .nullable()
  .transform((padding) =>
    padding === "40" || padding === "80" ? "auto" : omitNull(padding),
  )
  .optional();

import { z } from "zod";
import { StrapiImageOptionalSchema } from "~/services/cms/models/StrapiImage";
import { StrapiStringOptionalSchema } from "~/services/cms/models/StrapiStringOptional";
import { omitNull } from "~/util/omitNull";

export const StrapiButtonSchema = z.object({
  __component: z.literal("form-elements.button").optional(),
  look: z.enum(["primary", "secondary", "tertiary", "ghost"]),
  size: z.enum(["large", "medium", "small"]),
  fullWidth: z.boolean(),
  href: StrapiStringOptionalSchema,
  text: StrapiStringOptionalSchema,
  icon: StrapiImageOptionalSchema,
  iconPosition: z
    .enum(["left", "right"])
    .nullable()
    .transform(omitNull)
    .optional(),
});

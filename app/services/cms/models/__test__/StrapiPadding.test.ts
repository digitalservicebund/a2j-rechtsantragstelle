import { z } from "zod";
import {
  strapiPaddingOptions,
  StrapiPaddingOptionalSchema,
} from "../StrapiPadding";

describe("StrapiPadding", () => {
  it("accepts all valid padding values", () => {
    strapiPaddingOptions.forEach((option) => {
      expect(z.validate(StrapiPaddingOptionalSchema, option)).toBe(true);
    });
  });

  it("rejects invalid padding values", () => {
    expect(z.validate(StrapiPaddingOptionalSchema, "invalid")).toBe(false);
  });

  it("offers only auto and 0", () => {
    expect(strapiPaddingOptions).toEqual(["auto", "0"]);
  });

  it("reads old 40 and 80 values as auto until the content is migrated", () => {
    expect(StrapiPaddingOptionalSchema.parse("40")).toBe("auto");
    expect(StrapiPaddingOptionalSchema.parse("80")).toBe("auto");
    expect(StrapiPaddingOptionalSchema.parse("0")).toBe("0");
    expect(StrapiPaddingOptionalSchema.parse(null)).toBeUndefined();
  });
});

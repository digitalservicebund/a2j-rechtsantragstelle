import { type StrapiSchemas } from "~/services/cms/schemas";
import { getStrapiEntry } from "../getStrapiEntry";
import { StrapiPageHeaderSchema } from "~/services/cms/models/StrapiPageHeader";
import { getStrapiPageHeader } from "tests/factories/cmsModels/strapiPageHeader";
import { getStrapiFlowPage } from "tests/factories/cmsModels/strapiFlowPage";
import {
  fetchFlowPage,
  fetchMultipleTranslations,
  fetchSingleEntry,
} from "~/services/cms/index.server";
import type { ApiId } from "~/services/cms/schemas";
import omit from "lodash/omit";

vi.mock("~/services/cms/getStrapiEntry");

const mockCollections = (entries: Partial<Record<ApiId, unknown[]>>) =>
  vi
    .mocked(getStrapiEntry)
    .mockImplementation(async ({ apiId }) => entries[apiId] as never);

describe("services/cms", () => {
  beforeEach(() => vi.clearAllMocks());

  describe("fetchSingleEntry", () => {
    test("returns a page header entry", async () => {
      const pageHeader = getStrapiPageHeader();
      vi.mocked(getStrapiEntry).mockReturnValue(Promise.resolve([pageHeader]));
      expect(await fetchSingleEntry("page-header")).toEqual(
        await StrapiPageHeaderSchema.parseAsync(pageHeader),
      );
    });
  });

  describe("fetchFlowPage", () => {
    const flowId = "/beratungshilfe/antrag";
    const oldPage = getStrapiFlowPage({ stepId: "/step", form: [] });
    const newPage = {
      ...omit(oldPage, "flow_ids"),
      heading: "New heading",
      pageType: "form",
      resultType: null,
      flow_id: { flowId },
    };

    test("reads the old collection when Flow Pages has no match", async () => {
      mockCollections({ "flow-pages": [], "form-flow-pages": [oldPage] });

      const page = await fetchFlowPage("form-flow-pages", flowId, "/step");

      expect(page.heading).toBe(oldPage.heading);
    });

    test("falls back when Strapi has no Flow Pages yet", async () => {
      mockCollections({ "flow-pages": [null], "form-flow-pages": [oldPage] });

      const page = await fetchFlowPage("form-flow-pages", flowId, "/step");

      expect(page.heading).toBe(oldPage.heading);
    });

    test("reads Flow Pages in the old shape", async () => {
      mockCollections({ "flow-pages": [newPage], "form-flow-pages": [] });

      const page = await fetchFlowPage("form-flow-pages", flowId, "/step");

      expect(page.heading).toBe("New heading");
      expect(page.flow_ids).toEqual([{ flowId }]);
    });

    test("prefers Flow Pages over the old collection", async () => {
      mockCollections({
        "flow-pages": [newPage],
        "form-flow-pages": [oldPage],
      });

      const page = await fetchFlowPage("form-flow-pages", flowId, "/step");

      expect(page.heading).toBe("New heading");
    });

    test("filters Flow Pages by page type, step and flow", async () => {
      mockCollections({ "flow-pages": [newPage] });

      await fetchFlowPage("form-flow-pages", flowId, "/step");

      expect(getStrapiEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          apiId: "flow-pages",
          filters: expect.arrayContaining([
            { field: "pageType", value: "form" },
            { field: "stepId", value: "/step" },
            { field: "flow_id", nestedField: "flowId", value: flowId },
          ]),
        }),
      );
    });
  });

  describe("fetchMultipleTranslations", () => {
    test("returns translations for multiple scopes", async () => {
      const mockedTranslations: StrapiSchemas["translations"] = [
        {
          scope: "amtsgericht",
          locale: "de",
          field: [
            { name: "amtsgerichtKey", value: "amtsgerichtValue" },
            { name: "amtsgerichtKey2", value: "amtsgerichtValue2" },
          ],
        },
        {
          scope: "ausgaben",
          locale: "de",
          field: [
            { name: "ausgabenKey", value: "ausgabenValue" },
            { name: "ausgabenKey2", value: "ausgabenValue2" },
          ],
        },
      ];

      vi.mocked(getStrapiEntry).mockResolvedValue(mockedTranslations);

      expect(
        await fetchMultipleTranslations(["amtsgericht", "ausgaben"]),
      ).toEqual({
        amtsgericht: {
          amtsgerichtKey: "amtsgerichtValue",
          amtsgerichtKey2: "amtsgerichtValue2",
        },
        ausgaben: {
          ausgabenKey: "ausgabenValue",
          ausgabenKey2: "ausgabenValue2",
        },
      });
    });
  });
});

import { z } from "zod";
import { StrapiFlowIdSchema } from "./StrapiFlowId";
import { StrapiFormFlowPageSchema } from "./StrapiFormFlowPage";
import { StrapiHeadingSchema } from "./content/StrapiHeading";
import { StrapiResultPageSchema } from "./StrapiResultPage";
import { StrapiVorabCheckPageSchema } from "./StrapiVorabCheckPage";

// Form Pages link one flow, the old collections a list of flows
const withFlowIds = <
  T extends { flow_id: z.infer<typeof StrapiFlowIdSchema> },
>({
  flow_id,
  ...page
}: T) => ({ ...page, flow_ids: [flow_id] });

const FormPageSchema = StrapiFormFlowPageSchema.omit({ flow_ids: true })
  .extend({ pageType: z.literal("form"), flow_id: StrapiFlowIdSchema })
  .transform(({ pageType: _pageType, ...page }) => withFlowIds(page));

const VorabcheckPageSchema = StrapiVorabCheckPageSchema.omit({
  flow_ids: true,
})
  .extend({ pageType: z.literal("vorabcheck"), flow_id: StrapiFlowIdSchema })
  .transform(({ pageType: _pageType, ...page }) => withFlowIds(page));

// The old result page calls the result type pageType and the heading heading
const ResultPageSchema = StrapiResultPageSchema.omit({
  flow_ids: true,
  pageType: true,
  heading: true,
})
  .extend({
    pageType: z.literal("result"),
    resultType: StrapiResultPageSchema.shape.pageType,
    resultHeading: StrapiHeadingSchema,
    flow_id: StrapiFlowIdSchema,
  })
  .transform(({ pageType: _pageType, resultType, resultHeading, ...page }) =>
    withFlowIds({ ...page, pageType: resultType, heading: resultHeading }),
  );

// Entries of the Form Pages collection, in the shape of the old page collections
export const StrapiFlowPageSchema = z.discriminatedUnion("pageType", [
  FormPageSchema,
  VorabcheckPageSchema,
  ResultPageSchema,
]);

export type StrapiFlowPage = z.infer<typeof StrapiFlowPageSchema>;

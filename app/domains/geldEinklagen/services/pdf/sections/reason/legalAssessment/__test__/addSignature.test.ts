import type { GeldEinklagenFormularUserData } from "~/domains/geldEinklagen/formular/userData";
import { addSignature } from "../addSignature";
import {
  mockPdfKitDocument,
  mockPdfKitDocumentStructure,
} from "tests/factories/mockPdfKit";

describe("addSignature", () => {
  it("should render the klagende person's name without a representation field", () => {
    const mockStruct = mockPdfKitDocumentStructure();
    const mockDoc = mockPdfKitDocument(mockStruct);

    const mockDataNoLegalRepresentation: GeldEinklagenFormularUserData = {
      klagendePersonAnrede: "frau",
      klagendePersonTitle: "dr",
      klagendePersonVorname: "Anna",
      klagendePersonNachname: "Muster",
    };

    addSignature(mockDoc, mockStruct, mockDataNoLegalRepresentation);

    expect(mockDoc.text).toHaveBeenCalledWith("Frau Dr. Anna Muster");
  });
});

import { hasFilledKlagendePerson } from "../doneFunctions";

describe("hasFilledKlagendePerson", () => {
  const context = {
    klagendePersonVorname: "Anna",
    klagendePersonNachname: "Muster",
    klagendePersonStrasse: "Musterstraße",
    klagendePersonHausnummer: "1",
    klagendePersonPlz: "10823",
    klagendePersonOrt: "Berlin",
  };

  it("accepts complete klagende person details without legal representation data", () => {
    expect(hasFilledKlagendePerson({ context })).toBe(true);
  });

  it("rejects incomplete klagende person details", () => {
    expect(
      hasFilledKlagendePerson({
        context: { ...context, klagendePersonOrt: "" },
      }),
    ).toBe(false);
  });
});

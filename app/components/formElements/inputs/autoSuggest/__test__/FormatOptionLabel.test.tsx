import { render } from "@testing-library/react";
import AutoSuggestFormatOptionLabel from "../AutoSuggestFormatOptionLabel";

describe("AutoSuggestFormatOptionLabel", () => {
  it("should render the label if the context is a value", () => {
    const dataListOption = [{ label: "Paris", value: " any value" }];

    const { getByText } = render(
      AutoSuggestFormatOptionLabel(dataListOption[0], {
        context: "value",
        inputValue: "Paris",
        selectValue: dataListOption,
      }),
    );

    expect(getByText(dataListOption[0].label)).toBeInTheDocument();
  });

  it("should render the label and the subDescription without highlight if the context is a menu", () => {
    const dataListOption = [
      { label: "Paris", subDescription: "Paris, France", value: " any value" },
    ];

    const { queryByTestId } = render(
      AutoSuggestFormatOptionLabel(dataListOption[0], {
        context: "menu",
        inputValue: "any text",
        selectValue: dataListOption,
      }),
    );

    expect(
      queryByTestId("suggestion-item-label-highlight"),
    ).not.toBeInTheDocument();

    expect(
      queryByTestId("suggestion-item-subDescription-highlight"),
    ).not.toBeInTheDocument();
  });

  it("should render the label and the subDescription with highlight if the context is a menu", () => {
    const dataListOption = [
      {
        label: "Paris Charles de Gaulle",
        subDescription: "Paris, France",
        value: " any value",
      },
    ];

    const mockInputValue = "Paris";

    const { queryByTestId } = render(
      AutoSuggestFormatOptionLabel(dataListOption[0], {
        context: "menu",
        inputValue: mockInputValue,
        selectValue: dataListOption,
      }),
    );

    expect(
      queryByTestId("suggestion-item-label-highlight"),
    ).toBeInTheDocument();
    expect(queryByTestId("suggestion-item-label-highlight")?.innerHTML).toBe(
      mockInputValue,
    );

    expect(
      queryByTestId("suggestion-item-subDescription-highlight"),
    ).toBeInTheDocument();
    expect(
      queryByTestId("suggestion-item-subDescription-highlight")?.innerHTML,
    ).toBe(mockInputValue);
  });

  it("should render the label and the subDescription with highlight if the context is a menu even with empty space", () => {
    const dataListOption = [
      {
        label: "Paris Charles de Gaulle",
        subDescription: "Paris, France",
        value: " any value",
      },
    ];

    const mockInputValue = "Paris";
    const emptySpace = " ";

    const { queryByTestId } = render(
      AutoSuggestFormatOptionLabel(dataListOption[0], {
        context: "menu",
        inputValue: `${mockInputValue}${emptySpace}`,
        selectValue: dataListOption,
      }),
    );

    expect(
      queryByTestId("suggestion-item-label-highlight"),
    ).toBeInTheDocument();
    expect(queryByTestId("suggestion-item-label-highlight")?.innerHTML).toBe(
      mockInputValue,
    );

    expect(
      queryByTestId("suggestion-item-subDescription-highlight"),
    ).toBeInTheDocument();
    expect(
      queryByTestId("suggestion-item-subDescription-highlight")?.innerHTML,
    ).toBe(mockInputValue);
  });

  it("should not render bare text nodes next to elements, to stay stable under browser translation", () => {
    const dataListOption = [
      {
        label: "Paris Charles de Gaulle",
        subDescription: "Paris, France",
        value: " any value",
      },
    ];

    const { getByTestId } = render(
      AutoSuggestFormatOptionLabel(dataListOption[0], {
        context: "menu",
        inputValue: "Charles",
        selectValue: dataListOption,
      }),
    );

    const container = getByTestId("auto-suggest-input-menu-item");
    const parents = [container, ...container.querySelectorAll("*")];
    for (const parent of parents) {
      const hasElementChild = parent.children.length > 0;
      const hasTextChild = [...parent.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE,
      );
      expect(hasElementChild && hasTextChild).toBe(false);
    }
    expect(container.textContent).toBe("Paris Charles de GaulleParis, France");
  });

  describe("handling special characters in search input", () => {
    const testCases = [
      { label: "Berlin (BER)", input: "Berlin (BER)" },
      { label: "Frankfurt (FRA)", input: "(FRA)" },
      { label: "Munich (MUC) Airport", input: "(MUC)" },
      { label: "Test Airport (XYZ)", input: "Test Airport (" },
      { label: "Test ((Double))", input: "((Double))" },
      { label: "Test\\Backslash", input: "Test\\Backslash" },
      { label: "Multiple\\\\Backslashes", input: "Multiple\\\\" },
      { label: "Mixed (Test)\\Case", input: "(Test)\\Case" },
      { label: "Dot . character", input: "." },
      { label: "Caret ^ symbol", input: "^" },
      { label: "Dollar $ sign", input: "$" },
      { label: "Star * wildcard", input: "*" },
      { label: "Plus + symbol", input: "+" },
      { label: "Question mark ?", input: "?" },
      { label: "Opening ( parenthesis", input: "(" },
      { label: "Closing ) parenthesis", input: ")" },
      { label: "Opening [ bracket", input: "[" },
      { label: "Closing ] bracket", input: "]" },
      { label: "Opening { brace", input: "{" },
      { label: "Closing } brace", input: "}" },
      { label: "Backslash \\ character", input: "\\" },
      { label: "Pipe | symbol", input: "|" },
      { label: "Combo: .*+?", input: ".*+?" },
      { label: "Combo: ^$()[]{}", input: "^$()[]{}" },
      { label: "Combo: \\.*+?(){}", input: "\\.*+?(){}" },
      { label: "Combo: ((Test)[1-2]{3})", input: "((Test)[1-2]{3})" },
      { label: "Combo: |foo|bar|baz", input: "|foo|bar|baz" },
    ];

    testCases.forEach(({ label, input }) => {
      it(`should highlight "${input}" in "${label}"`, () => {
        const dataListOption = [
          {
            label,
            subDescription: label,
            value: "TEST",
          },
        ];

        const { queryByTestId } = render(
          AutoSuggestFormatOptionLabel(dataListOption[0], {
            context: "menu",
            inputValue: input,
            selectValue: dataListOption,
          }),
        );

        const highlightedElement = queryByTestId(
          "suggestion-item-label-highlight",
        );

        expect(highlightedElement).toBeInTheDocument();
        expect(highlightedElement?.innerHTML).toBe(input);
      });
    });
  });
});

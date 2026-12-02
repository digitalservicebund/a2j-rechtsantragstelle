import escapeRegExp from "lodash/escapeRegExp";
import type { FormatOptionLabelMeta } from "react-select";
import type { DataListOptions } from "~/services/dataListOptions/getDataListOptions";

function splitHighlightWord(
  text: string | undefined,
  matchWord: string,
): string[] {
  if (!text) return [];
  return text.split(new RegExp(`(${escapeRegExp(matchWord)})`, "gi"));
}

// Every text part is wrapped in an element (never a bare text node next to elements):
// browser translation (e.g. Google Translate) replaces text nodes with <font> elements,
// which makes React fail with "NotFoundError: Failed to execute 'insertBefore'/'removeChild' on 'Node'".
// The key includes the text, so changed text mounts a new element instead of patching a detached text node.
const renderHighlightText = (
  wordParts: string[],
  matchWord: string,
  testId: string,
) => {
  return wordParts
    .filter((wordPart) => wordPart !== "")
    .map((wordPart, index) =>
      wordPart.toLowerCase() === matchWord.toLowerCase() ? (
        // oxlint-disable-next-line react/no-array-index-key
        <strong data-testid={testId} key={`${wordPart}-${index}`}>
          {wordPart}
        </strong>
      ) : (
        // oxlint-disable-next-line react/no-array-index-key
        <span key={`${wordPart}-${index}`}>{wordPart}</span>
      ),
    );
};

const AutoSuggestFormatOptionLabel = (
  { label, subDescription }: DataListOptions,
  { context, inputValue }: FormatOptionLabelMeta<DataListOptions>,
) => {
  if (context === "value") {
    return <span className="focus:text-blue-100">{label}</span>;
  }

  const inputWithoutSpace = inputValue.trim();

  const labelParts = splitHighlightWord(label, inputWithoutSpace);
  const subDescriptionParts = splitHighlightWord(
    subDescription,
    inputWithoutSpace,
  );

  return (
    <div
      data-testid="auto-suggest-input-menu-item"
      className="kern-body"
      style={{ flex: "10" }}
    >
      {renderHighlightText(
        labelParts,
        inputWithoutSpace,
        "suggestion-item-label-highlight",
      )}
      <div className="primary">
        {renderHighlightText(
          subDescriptionParts,
          inputWithoutSpace,
          "suggestion-item-subDescription-highlight",
        )}
      </div>
    </div>
  );
};

export default AutoSuggestFormatOptionLabel;

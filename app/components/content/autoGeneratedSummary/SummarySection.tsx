import { useRef } from "react";
import type { SummaryItem } from "~/services/summary/types";
import { Icon } from "../../common/Icon";

const SummarySectionRow = ({
  id,
  question,
  answer,
}: {
  readonly id?: string;
  readonly question: string;
  readonly answer: string;
}) => (
  <dl className="flex flex-wrap items-start gap-kern-space-small md:gap-kern-space-x-large">
    <dt className="kern-label text-kern-medium-static md:w-1/2!" id={id}>
      {question}
    </dt>
    <dd className="kern-body text-kern-medium-static md:flex-1">{answer}</dd>
  </dl>
);

const SummarySection = ({
  item,
  itemId,
  startOpened,
  onToggle,
}: {
  readonly item: SummaryItem;
  readonly itemId: string | number;
  readonly startOpened?: boolean;
  readonly onToggle?: (itemId: string | number, isOpen: boolean) => void;
}) => {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  const handleToggle = () => {
    if (onToggle && detailsRef.current) {
      onToggle(itemId, detailsRef.current.open);
    }
  };

  return (
    <div className="kern-accordion-group">
      <details
        ref={detailsRef}
        className="kern-accordion"
        open={startOpened}
        onToggle={handleToggle}
      >
        <summary className="kern-accordion__header">
          <h2 className="kern-title">{item.title}</h2>
        </summary>
        <section className="kern-accordion__body">
          {item.fields.map((field, index) => (
            <div
              key={field.id}
              className={`bg-white p-kern-space-default flex flex-col gap-kern-space-small mb-kern-space-small ${index === 0 && !item.arrayGroups ? "mt-kern-space-small" : ""}`}
            >
              {field.multipleQuestions ? (
                field.multipleQuestions.map((qa) => (
                  <SummarySectionRow
                    key={qa.id}
                    id={`${field.id}-${qa.id}`}
                    question={qa.question}
                    answer={qa.answer}
                  />
                ))
              ) : (
                <SummarySectionRow
                  id={field.id}
                  question={field.question}
                  answer={field.answer}
                />
              )}

              {field.editUrl && (
                <a
                  href={field.editUrl}
                  className="kern-link no-underline! hover:underline!"
                  aria-describedby={
                    field.multipleQuestions
                      ? `${field.id}-${field.multipleQuestions[0].id}`
                      : field.id
                  }
                >
                  <Icon name="edit" />
                  Bearbeiten
                </a>
              )}
            </div>
          ))}

          {item.arrayGroups?.map((arrayGroup, groupIndex) => (
            <div
              key={`array-group-${arrayGroup.id}`}
              className={`${groupIndex === 0 && item.fields.length === 0 ? "mt-16" : ""}`}
            >
              <div className="p-12 mb-8">
                <h3 className="kern-label">{arrayGroup.title}</h3>
              </div>
              {arrayGroup.items.map((arrayItem, itemIndex) => (
                <div
                  // oxlint-disable-next-line react/no-array-index-key
                  key={`array-item-${arrayGroup.id}-${itemIndex}`}
                  className="bg-white p-kern-space-default flex flex-col gap-kern-space-small mb-kern-space-small "
                >
                  {arrayItem.title && (
                    <h4 className="mb-8" id={arrayItem.id}>
                      {arrayItem.title}
                    </h4>
                  )}

                  {arrayItem.multipleQuestions ? (
                    arrayItem.multipleQuestions.map((qa) => (
                      <SummarySectionRow
                        key={qa.id}
                        id={`${arrayItem.id}-${qa.id}`}
                        question={qa.question}
                        answer={qa.answer}
                      />
                    ))
                  ) : (
                    <SummarySectionRow
                      id={arrayItem.title ? undefined : arrayItem.id}
                      question={arrayItem.question}
                      answer={arrayItem.answer}
                    />
                  )}

                  {arrayItem.editUrl && (
                    <a
                      href={arrayItem.editUrl}
                      className="kern-link no-underline!"
                      aria-describedby={
                        Boolean(arrayItem.title) || !arrayItem.multipleQuestions
                          ? arrayItem.id
                          : `${arrayItem.id}-${arrayItem.multipleQuestions[0].id}`
                      }
                    >
                      <Icon name="edit" />
                      Bearbeiten
                    </a>
                  )}
                </div>
              ))}
            </div>
          ))}
        </section>
      </details>
    </div>
  );
};

export default SummarySection;

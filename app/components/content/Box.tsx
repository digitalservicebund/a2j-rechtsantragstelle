import Image, { type ImageProps } from "~/components/common/Image";
import { GridItem } from "~/components/layout/grid/GridItem";
import { arrayIsNonEmpty } from "~/util/array";
import Label, { type LabelProps } from "~/components/common/Label";
import Button, { type ButtonProps } from "~/components/common/Button";
import ButtonContainer from "~/components/common/ButtonContainer";
import Heading, { type HeadingProps } from "../common/Heading";
import RichText from "~/components/common/RichText";
import BoxItem, { type BoxItemProps } from "./BoxItem";
import classNames from "classnames";

type BoxProps = {
  id?: number;
  identifier?: string;
  label?: LabelProps;
  heading?: HeadingProps;
  subline?: HeadingProps;
  content?: { html: string } | React.ReactNode;
  buttons?: ButtonProps[];
  image?: ImageProps;
  items?: BoxItemProps[];
  wrap: boolean;
  hasContentBackgroundColor: boolean;
};

const Box = ({
  id,
  identifier,
  label,
  heading,
  subline,
  content,
  buttons,
  image,
  items,
  wrap,
  hasContentBackgroundColor,
}: BoxProps) => {
  const labelElementId = label
    ? `box-label-${identifier?.toLowerCase() ?? id}`
    : undefined;

  const hasHeader = Boolean(label ?? heading ?? subline ?? content);
  const hasItems = arrayIsNonEmpty(items);

  const contentBlock = (
    <div className="flex flex-col">
      <div className="flex flex-col gap-kern-space-default">
        {label && (
          <Label
            {...label}
            className="text-kern-layout-text-muted! font-normal! pt-0! pb-0!"
            elementId={labelElementId}
          />
        )}
        {heading && (
          <Heading
            {...heading}
            ariaDescribedby={labelElementId}
            className="pt-0! pb-0!"
            managedByParent
          />
        )}
        {subline && (
          <Heading
            {...subline}
            ariaDescribedby={labelElementId}
            managedByParent
          />
        )}
        {content &&
          (typeof content === "object" && "html" in content ? (
            <RichText {...content} />
          ) : (
            content
          ))}
      </div>
      {hasItems && (
        <div
          className={classNames(
            "flex flex-col justify-start align-start gap-kern-space-x-large",
            { "pt-kern-space-x-large": hasHeader },
          )}
          data-testid="box-item-container"
        >
          {items.map((item) => (
            <BoxItem key={item.id} {...item} />
          ))}
        </div>
      )}
      {arrayIsNonEmpty(buttons) && (
        <ButtonContainer
          className={classNames("kern-button-group", {
            "pt-kern-space-default": hasHeader || hasItems,
          })}
        >
          {buttons.map((button) => (
            <Button
              key={button.text ?? button.href}
              textClassName="break-all"
              {...button}
            />
          ))}
        </ButtonContainer>
      )}
    </div>
  );

  return (
    <GridItem
      mdColumn={{ start: 1, span: 8 }}
      lgColumn={{ start: 3, span: 8 }}
      xlColumn={{ start: 3, span: 8 }}
      id={identifier}
    >
      <div
        className={classNames(
          "flex flex-col gap-kern-space-small lg:px-0 xl:px-0",
          { "px-kern-space-large": !wrap },
          { "py-kern-space-x-large": hasContentBackgroundColor },
        )}
      >
        {image ? (
          <div className="flex flex-col lg:flex-row items-start gap-kern-space-large">
            <div className="shrink-0 max-w-full lg:max-w-[200px]">
              <Image {...image} />
            </div>
            <div className="flex-1 min-w-0">{contentBlock}</div>
          </div>
        ) : (
          contentBlock
        )}
      </div>
    </GridItem>
  );
};

export default Box;

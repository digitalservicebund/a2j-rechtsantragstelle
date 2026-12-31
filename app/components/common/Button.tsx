import classNames from "classnames";
import { cloneElement, type ReactElement } from "react";
import Image, { type ImageProps } from "~/components/common/Image";
import { isExternalUrl, isFileDownloadUrl } from "~/util/url";

type ReactElementWithClassname = ReactElement<{ className: string }>;

export type ButtonProps = {
  text?: string;
  look?: "primary" | "secondary" | "tertiary" | "ghost";
  href?: string;
  iconLeft?: ReactElementWithClassname;
  iconRight?: ReactElementWithClassname;
  icon?: ImageProps; // CMS image, rendered as iconLeft or iconRight depending on iconPosition
  iconPosition?: "left" | "right";
  fullWidth?: boolean;
  textClassName?: string;
  type?: HTMLButtonElement["type"];
};

type LinkProps = React.ComponentPropsWithoutRef<"a">;

const ICON_SIZE = 24;

function formatIcon(icon?: ReactElementWithClassname) {
  if (!icon) return undefined;
  const className = `${icon.props.className ?? ""}`;
  return cloneElement(icon, { className });
}

// for links that look like buttons, we want to add an event handler so that it can
// be activated with the space bar
// see: https://github.com/digitalservicebund/a2j-rechtsantragstelle/commit/43710c9e7d59e06f304830cc7e6b92893e7c7aa1#commitcomment-144257987
const onKeyDown = (event: React.KeyboardEvent<HTMLAnchorElement>) => {
  if (event.code === "Space") {
    event.currentTarget.click();
    event.preventDefault();
  }
};

type ButtonIconProps = {
  icon: ImageProps;
  look: NonNullable<ButtonProps["look"]>;
};

function renderCmsIcon({ icon, look }: ButtonIconProps) {
  if (icon.svgString) {
    // Used as a mask, so that KERN sets the color matching the button (".kern-btn--* > .kern-icon")
    const svg = icon.svgString.slice(icon.svgString.search("<svg"));
    const { alternativeText } = icon;
    return (
      <span
        className={classNames("kern-icon", { "bg-current": look === "ghost" })}
        style={{
          mask: `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / contain no-repeat`,
        }}
        {...(alternativeText
          ? { role: "img", "aria-label": alternativeText }
          : { "aria-hidden": true })}
      />
    );
  }

  return (
    <Image
      {...icon}
      width={ICON_SIZE}
      height={ICON_SIZE}
      className={classNames("shrink-0", {
        "brightness-0 invert forced-colors:filter-none": look === "primary",
      })}
    />
  );
}

function Button({
  children,
  text,
  iconLeft,
  iconRight,
  icon,
  iconPosition = "left",
  fullWidth,
  look,
  href,
  textClassName,
  disabled,
  ...props
}: ButtonProps & LinkProps & React.ComponentPropsWithRef<"button">) {
  const buttonClasses = classNames(
    "kern-btn",
    {
      "kern-btn--primary": !look || look === "primary",
      "kern-btn--secondary": look === "secondary",
      "kern-btn--tertiary": look === "tertiary",
      "kern-btn--block": fullWidth,
      "kern-btn--disabled pointer-events-none": disabled,
    },
    props.className,
  );

  const textSpan = text ? (
    <span className={classNames("kern-label", textClassName)}>{text}</span>
  ) : (
    ""
  );
  const childrenSpan = (
    <span className={classNames("kern-label", textClassName)}>{children}</span>
  );
  const cmsIcon = icon && renderCmsIcon({ icon, look: look ?? "primary" });
  iconLeft = formatIcon(
    iconLeft ?? (iconPosition === "left" ? cmsIcon : undefined),
  );
  iconRight = formatIcon(
    iconRight ?? (iconPosition === "right" ? cmsIcon : undefined),
  );

  if (href) {
    const isExternal = isExternalUrl(href);
    const isFile = isFileDownloadUrl(href);
    const opts =
      isFile || isExternal ? { target: "_blank", rel: "noopener" } : {};
    if (isExternal) opts.rel = "noopener noreferrer";

    return (
      <a
        {...(props as LinkProps)}
        href={disabled ? undefined : href}
        className={buttonClasses}
        onKeyDown={onKeyDown}
        {...opts}
      >
        {iconLeft} {children ? childrenSpan : textSpan} {iconRight}
      </a>
    );
  }

  return (
    <button
      {...(props as ButtonProps)}
      className={buttonClasses}
      disabled={disabled}
    >
      {iconLeft} {children ? childrenSpan : textSpan} {iconRight}
    </button>
  );
}

export default Button;

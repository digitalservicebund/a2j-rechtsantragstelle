import { useEffect, useRef, useState } from "react";
import { useBlocker } from "react-router";
import { type FormApi } from "@rvf/react-router";
import { type UserData } from "~/domains/userData";
import { DialogWithButtons } from "../common/dialogs/DialogWithButtons";
import { translations } from "~/services/translations/translations";

type Props = {
  form: FormApi<any>;
  isSubmitting: boolean;
};

const allowedPaths = ["/persoenliche-daten-loeschen"];

const isAllowed = (targetPathOrUrl: string) => {
  return allowedPaths.some((allowed) => {
    let targetPath = targetPathOrUrl;
    try {
      const parsed = new URL(targetPathOrUrl, window.location.origin);
      targetPath = parsed.pathname;
    } catch {
      // relative path
    }

    const normTarget = targetPath.replace(/^(.*?)\/*$/, "$1") || "/";
    const normAllowed = allowed.replace(/^(.*?)\/*$/, "$1") || "/";

    if (normTarget === normAllowed) {
      return true;
    }

    if (normAllowed !== "/" && normTarget.startsWith(`${normAllowed}/`)) {
      return true;
    }

    return false;
  });
};

function isAnyVisibleFieldDirty(form: FormApi<any>): boolean {
  const formElement = document.querySelector(
    "form#form-flow",
  ) as HTMLFormElement;
  if (!formElement) return false;

  // Query all interactive input elements
  const elements = formElement.querySelectorAll<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >("input, select, textarea");

  const checkedNames = new Set<string>();

  const stepData = form.defaultValue() as UserData;

  const allValuesUndefined = Object.values(stepData).every(
    (val) => val === undefined,
  );

  if (allValuesUndefined) {
    return false;
  }

  for (const element of Array.from(elements)) {
    const name = element.name;
    const isAutoSuggestionInput = element.parentElement?.className.includes(
      "auto-suggestion-input-div",
    );

    // Ignore nameless elements
    if (!name) {
      continue;
    }

    // Ignore hidden inputs that are not auto suggestion
    if (element.type === "hidden" && !isAutoSuggestionInput) {
      continue;
    }

    if (checkedNames.has(name)) {
      continue;
    }
    checkedNames.add(name);

    // Radios share a name, so the first element's value is not the selected one
    const currentValue =
      element.type === "radio"
        ? (formElement.querySelector<HTMLInputElement>(
            `input[type="radio"][name="${CSS.escape(name)}"]:checked`,
          )?.value ?? "")
        : element.value;

    const defaultValue = String(form.getInputProps(name).defaultValue ?? "");

    // Masked inputs (e.g. IBAN) display the stored value with spaces added
    const ignoreWhitespace = "ignoreWhitespace" in element.dataset;
    const normalize = (value: string) =>
      ignoreWhitespace ? value.replaceAll(/\s/g, "") : value;

    if (normalize(defaultValue) !== normalize(currentValue)) {
      return true;
    }
  }

  return false;
}

export const UnsavedChanges = ({ form, isSubmitting }: Props) => {
  const [pendingExternalUrl, setPendingExternalUrl] = useState<string | null>(
    null,
  );
  const dialogRef = useRef<HTMLDialogElement>(null);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (
      isSubmitting ||
      currentLocation.pathname === nextLocation.pathname ||
      isAllowed(nextLocation.pathname)
    )
      return false;

    return isAnyVisibleFieldDirty(form);
  });

  useEffect(() => {
    if (isSubmitting) return;

    const handleAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");

      if (!anchor) return;

      const href = anchor.getAttribute("href");
      const targetAttr = anchor.getAttribute("target");

      if (!href || href.startsWith("#") || targetAttr === "_blank") {
        return;
      }

      if (isAllowed(anchor.href) || isAllowed(href)) {
        return;
      }

      if (isAnyVisibleFieldDirty(form)) {
        event.preventDefault();
        event.stopPropagation();
        setPendingExternalUrl(anchor.href);
      }
    };

    document.addEventListener("click", handleAnchorClick, true);
    return () => {
      document.removeEventListener("click", handleAnchorClick, true);
    };
  }, [form, isSubmitting]);

  const isModalOpen =
    blocker.state === "blocked" || pendingExternalUrl !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isModalOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isModalOpen]);

  const handleCancel = () => {
    dialogRef.current?.close();
    if (blocker.state === "blocked") {
      blocker.reset();
    }
    setPendingExternalUrl(null);
  };

  const handleConfirmLeave = () => {
    dialogRef.current?.close();
    if (blocker.state === "blocked") {
      blocker.proceed();
    } else if (pendingExternalUrl) {
      window.location.href = pendingExternalUrl;
    }
    setPendingExternalUrl(null);
  };

  // Keep DialogWithButtons mounted at all times so dialogRef stays attached to the DOM node
  return (
    <DialogWithButtons
      title={translations.unsavedChangesDialog.title.de}
      description={<p>{translations.unsavedChangesDialog.content.de}</p>}
      leftButton={{
        onClick: handleCancel,
        description: translations.unsavedChangesDialog.cancelButton.de,
      }}
      rightButton={{
        onClick: handleConfirmLeave,
        description: translations.unsavedChangesDialog.continueButton.de,
      }}
      closeDialog={handleCancel}
      dialogRef={dialogRef}
      pending={false}
    />
  );
};

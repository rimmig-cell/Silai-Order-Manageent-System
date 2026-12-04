import { ChevronPath, type ChevronStep } from "@/components/ui/chevron-path";
import type { PathStep } from "@/features/quotations/path";

function toChevron(step: PathStep, last: boolean): ChevronStep {
  const won = last && step.state === "done";
  return {
    ...step,
    state: won ? "success" : step.state,
    here: won || (step.state !== "done" && step.state !== "upcoming"),
  };
}

/** The sales path of a quotation, from first contact up to Won. */
export function DealPath({ steps }: { steps: PathStep[] }) {
  return (
    <ChevronPath
      label="Deal path"
      steps={steps.map((step, index) => toChevron(step, index === steps.length - 1))}
    />
  );
}

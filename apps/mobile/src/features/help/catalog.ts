import { helpCatalogPart1 } from "@/features/help/help-catalog-part1";
import { helpCatalogPart2 } from "@/features/help/help-catalog-part2";
import { helpCatalogPart3 } from "@/features/help/help-catalog-part3";
import { helpCatalogPart4 } from "@/features/help/help-catalog-part4";
import { helpCatalogPart5 } from "@/features/help/help-catalog-part5";

// One list of names and plain-word descriptions for the app's icon buttons.
// Each entry says what the button does now, including its states and any
// gesture that changes it. Long press any icon button to show its label.
export const HELP = {
  ...helpCatalogPart1,
  ...helpCatalogPart2,
  ...helpCatalogPart3,
  ...helpCatalogPart4,
  ...helpCatalogPart5,
} as const;

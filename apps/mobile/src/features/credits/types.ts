export {
  BUNDLED_CREDITS,
  CREDIT_PLACEMENTS,
  CREDIT_SCHEMA_VERSION,
  CreditCategory,
  CreditItem,
  CreditList,
  CreditPlacement,
  isAllowedCreditUrl,
  readCreditList,
} from "@/features/credits/types-helpers";

// Credits for the developer's own projects. They are not network content in
// the usual sense: they are a small, honest note shown only at rest moments.
// Every field is checked before use, so a bad file can never break a screen.

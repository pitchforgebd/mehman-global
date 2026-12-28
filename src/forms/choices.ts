import { DEPLOYMENT_COUNTRIES, POSITIONS } from "@/forms/schemas";

/**
 * What the forms' lists offer (D-169): the Job categories and Countries
 * screens, or the built-in list while a screen is empty. The page and the
 * Server Action build them with the same functions, so what is offered is what
 * is accepted.
 */
const OTHER = "Other";
/** `CandidateApplication.position` holds no more. */
const MAX_TRADE = 80;

const withOther = (values: readonly string[]) => [
  ...new Set([...values.filter((value) => value !== OTHER), OTHER]),
];

export function tradeChoices(jobCategories: readonly string[]): string[] {
  return withOther(
    jobCategories.length > 0 ? jobCategories.map((title) => title.slice(0, MAX_TRADE)) : POSITIONS,
  );
}

export function preferredCountryChoices(countries: readonly string[]): string[] {
  return deploymentCountryChoices(countries).filter((name) => name !== OTHER);
}

export function deploymentCountryChoices(countries: readonly string[]): string[] {
  return withOther(countries.length > 0 ? countries : DEPLOYMENT_COUNTRIES);
}

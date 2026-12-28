/** Every state an application can be in, in the order they happen. */
export const CANDIDATE_STATUSES = [
  "NEW",
  "SCREENING",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "DEPLOYED",
  "REJECTED",
  "ON_HOLD",
  "SPAM",
] as const;

export type CandidateStatusName = (typeof CANDIDATE_STATUSES)[number];

/** What staff read. `SCREENING` is stored; "Reviewed" is what it is called (D-169). */
export const CANDIDATE_STATUS_LABEL: Record<CandidateStatusName, string> = {
  NEW: "New",
  SCREENING: "Reviewed",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  SELECTED: "Selected",
  DEPLOYED: "Deployed",
  REJECTED: "Rejected",
  ON_HOLD: "On hold",
  SPAM: "Spam",
};

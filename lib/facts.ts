/**
 * Facts the owner has not confirmed yet. One place to change them.
 * Each value is the version most public listings agree on (see docs/research.md).
 * Both are on the launch checklist as "confirm with owner" (docs/owner-questions.md).
 */
export const FACTS = {
  /** Google, Restaurant Guru and Tourist.com say nr. 9; TripAdvisor says 101. */
  street: "Bukureshes, nr. 9",
  /** Google, Restaurant Guru, Tourist.com and TripAdvisor say 23:30; the Instagram bio says 23:00. */
  closes: "23:30",
} as const;

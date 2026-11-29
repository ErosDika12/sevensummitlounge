/**
 * Facts the owner has not confirmed yet. One place to change them.
 * Each value is the version most public listings agree on (see docs/research.md).
 * Both are on the launch checklist as "confirm with owner" (docs/owner-questions.md).
 *
 * These are written into the database once (migration 003); after that the
 * admin is where the owner edits them.
 */
export const FACTS = {
  /** Google, Restaurant Guru and Tourist.com say nr. 9; TripAdvisor says 101. */
  street: "Bukureshes, nr. 9",
  /** Google, Restaurant Guru, Tourist.com and TripAdvisor say 23:30; the Instagram bio says 23:00. */
  closes: "23:30",
  /**
   * WhatsApp button in the mobile action bar and the contact block.
   * Off until the owner confirms the number below is on WhatsApp.
   */
  whatsappEnabled: false,
  whatsappNumber: "38349947666",
} as const;

import type { Statement } from "./migrations";

/**
 * Migration 005 (v5 cozy).
 * - team: people shown in the "Njihuni me ne" section. Empty until the owners add someone;
 *   a member shows on the site only when visible and a photo is set.
 */

export const V5_STATEMENTS: Statement[] = [
  {
    sql: `CREATE TABLE IF NOT EXISTS team (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      role JSONB NOT NULL DEFAULT '{"sq":"","en":""}',
      bio JSONB NOT NULL DEFAULT '{"sq":"","en":""}',
      photo JSONB NULL,
      visible BOOLEAN NOT NULL DEFAULT false,
      sort INT NOT NULL DEFAULT 0
    )`,
  },
];

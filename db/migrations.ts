import { SEED_STATEMENTS } from "./seed";
import { V3_STATEMENTS } from "./v3";
import { V4_STATEMENTS } from "./v4";
import { V5_STATEMENTS } from "./v5";

export type Statement = { sql: string; params?: unknown[] };
export type Migration = { id: string; statements: Statement[] };

const s = (sql: string): Statement => ({ sql });

/**
 * Every schema and one-time data change, in order. Each runs once per database
 * (tracked in schema_migrations) and never again, so redeploys never overwrite
 * what the owner edited in the admin. Never edit a migration that has shipped:
 * add a new one.
 *
 * Bilingual text is stored as JSONB: {"sq": "...", "en": "..."}.
 */
export const MIGRATIONS: Migration[] = [
  {
    id: "001_initial_schema",
    statements: [
      s(`CREATE TABLE settings (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`),
      s(`CREATE TABLE opening_hours (
        weekday INT PRIMARY KEY CHECK (weekday BETWEEN 0 AND 6),
        opens TEXT NOT NULL,
        closes TEXT NOT NULL,
        closed BOOLEAN NOT NULL DEFAULT false
      )`),
      s(`CREATE TABLE closures (
        id SERIAL PRIMARY KEY,
        date_from DATE NOT NULL,
        date_to DATE NOT NULL,
        note JSONB NOT NULL DEFAULT '{"sq":"","en":""}'
      )`),
      s(`CREATE TABLE menu_categories (
        id SERIAL PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        name JSONB NOT NULL,
        icon TEXT NOT NULL DEFAULT 'utensils',
        sort INT NOT NULL DEFAULT 0,
        visible BOOLEAN NOT NULL DEFAULT true
      )`),
      s(`CREATE TABLE menu_items (
        id SERIAL PRIMARY KEY,
        category_id INT NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
        name JSONB NOT NULL,
        description JSONB NOT NULL DEFAULT '{"sq":"","en":""}',
        price_cents INT,
        image JSONB,
        tags TEXT[] NOT NULL DEFAULT '{}',
        meal_times TEXT[] NOT NULL DEFAULT '{}',
        sort INT NOT NULL DEFAULT 0,
        visible BOOLEAN NOT NULL DEFAULT true,
        sold_out BOOLEAN NOT NULL DEFAULT false,
        signature_order INT
      )`),
      s(`CREATE TABLE gallery (
        id SERIAL PRIMARY KEY,
        image JSONB NOT NULL,
        alt JSONB NOT NULL,
        grp TEXT NOT NULL DEFAULT 'terrace',
        sort INT NOT NULL DEFAULT 0
      )`),
      s(`CREATE TABLE story_peaks (
        id SERIAL PRIMARY KEY,
        peak TEXT NOT NULL,
        continent JSONB NOT NULL,
        height_m INT NOT NULL,
        year INT,
        sort INT NOT NULL DEFAULT 0
      )`),
      s(`CREATE TABLE story_photos (
        id SERIAL PRIMARY KEY,
        image JSONB NOT NULL,
        alt JSONB NOT NULL,
        caption JSONB NOT NULL DEFAULT '{"sq":"","en":""}',
        sort INT NOT NULL DEFAULT 0
      )`),
      s(`CREATE TABLE events (
        id SERIAL PRIMARY KEY,
        starts_at TIMESTAMPTZ NOT NULL,
        title JSONB NOT NULL,
        description JSONB NOT NULL DEFAULT '{"sq":"","en":""}',
        poster JSONB,
        alt JSONB NOT NULL DEFAULT '{"sq":"","en":""}'
      )`),
      s(`CREATE TABLE reviews (
        id SERIAL PRIMARY KEY,
        reviewer_name TEXT NOT NULL,
        platform TEXT NOT NULL,
        review_month TEXT NOT NULL,
        rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
        text TEXT NOT NULL,
        source_url TEXT NOT NULL DEFAULT '',
        visible BOOLEAN NOT NULL DEFAULT true,
        sort INT NOT NULL DEFAULT 0
      )`),
      s(`CREATE TABLE ratings (
        id SERIAL PRIMARY KEY,
        platform TEXT NOT NULL,
        score NUMERIC(2,1) NOT NULL,
        review_count INT NOT NULL,
        checked_on DATE NOT NULL,
        source_url TEXT NOT NULL DEFAULT '',
        note JSONB NOT NULL DEFAULT '{"sq":"","en":""}',
        visible BOOLEAN NOT NULL DEFAULT true,
        sort INT NOT NULL DEFAULT 0
      )`),
      s(`CREATE TABLE reservations (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        res_date DATE NOT NULL,
        res_time TEXT NOT NULL,
        guests INT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        lang TEXT NOT NULL DEFAULT 'sq',
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','confirmed','declined')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`),
      s(`CREATE TABLE admins (
        id SERIAL PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        token_version INT NOT NULL DEFAULT 1,
        password_source TEXT NOT NULL DEFAULT 'env',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`),
      s(`CREATE TABLE rate_limits (
        key TEXT PRIMARY KEY,
        count INT NOT NULL,
        window_start TIMESTAMPTZ NOT NULL
      )`),
      s(`CREATE TABLE trash (
        id SERIAL PRIMARY KEY,
        kind TEXT NOT NULL,
        payload JSONB NOT NULL,
        deleted_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`),
    ],
  },
  { id: "002_initial_seed", statements: SEED_STATEMENTS },
  { id: "003_v3_redesign", statements: V3_STATEMENTS },
  { id: "004_v4_redesign", statements: V4_STATEMENTS },
  { id: "005_v5_cozy", statements: V5_STATEMENTS },
];

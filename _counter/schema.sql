CREATE TABLE IF NOT EXISTS seen_browsers (
  digest BLOB PRIMARY KEY CHECK (length(digest) = 32)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS visitor_totals (
  country TEXT PRIMARY KEY CHECK (country GLOB '[A-Z][A-Z]'),
  visitors INTEGER NOT NULL CHECK (visitors > 0)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS city_totals (
  country TEXT NOT NULL,
  region TEXT NOT NULL,
  city TEXT NOT NULL,
  lon REAL,
  lat REAL,
  visitors INTEGER NOT NULL CHECK (visitors > 0),
  PRIMARY KEY (country, region, city)
) WITHOUT ROWID;

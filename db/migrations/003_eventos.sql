CREATE TABLE events (
    id uuid PRIMARY KEY,
    organizer_id uuid NOT NULL REFERENCES users(id),
    name text NOT NULL CHECK (btrim(name) <> ''),
    starts_at timestamptz NOT NULL,
    location text NOT NULL CHECK (btrim(location) <> ''),
    capacity integer NOT NULL CHECK (capacity > 0),
    price_cents integer NOT NULL CHECK (price_cents > 0),
    status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'cancelled')),
    cancelled_at timestamptz,
    CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL))
);
CREATE INDEX events_organizer_idx ON events (organizer_id, starts_at, id);
CREATE INDEX events_public_idx ON events (starts_at, id) WHERE status = 'published';

CREATE TABLE tickets (
    id uuid PRIMARY KEY,
    event_id uuid NOT NULL REFERENCES events(id),
    participant_id uuid REFERENCES users(id),
    buyer_email text NOT NULL CHECK (btrim(buyer_email) <> ''),
    channel text NOT NULL CHECK (channel IN ('vitrine', 'parceiro')),
    code text NOT NULL UNIQUE,
    price_cents integer NOT NULL CHECK (price_cents > 0),
    status text NOT NULL CHECK (status IN ('pending', 'confirmed', 'declined', 'cancelled', 'refunded')),
    checked_in_at timestamptz,
    CHECK ((channel = 'vitrine') = (participant_id IS NOT NULL))
);
CREATE INDEX tickets_event_status_idx ON tickets (event_id, status);
CREATE INDEX tickets_participant_idx ON tickets (participant_id) WHERE participant_id IS NOT NULL;

CREATE TABLE payment_jobs (
    ticket_id uuid PRIMARY KEY REFERENCES tickets(id),
    due_at timestamptz NOT NULL,
    outcome text NOT NULL CHECK (outcome IN ('confirmed', 'declined')),
    processed_at timestamptz
);
CREATE INDEX payment_jobs_due_idx ON payment_jobs (due_at, ticket_id) WHERE processed_at IS NULL;

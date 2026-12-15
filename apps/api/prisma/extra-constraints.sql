-- 1. One active alert per user (a unique rule that only counts "active" rows)
CREATE UNIQUE INDEX one_active_alert_per_user
  ON alerts (user_id)
  WHERE status IN ('PENDING', 'DISPATCHED', 'ESCALATING', 'ACKNOWLEDGED');

-- 2. One active Safe-Walk per user
CREATE UNIQUE INDEX one_active_walk_per_user
  ON safe_walk_sessions (user_id)
  WHERE status IN ('ACTIVE', 'GRACE');

-- 3. Safe-Walk: ends after it starts, never more than 8 hours in total
ALTER TABLE safe_walk_sessions
  ADD CONSTRAINT walk_expires_after_start CHECK (expires_at > started_at),
  ADD CONSTRAINT walk_max_8_hours CHECK (expires_at <= started_at + interval '8 hours');

-- 4. Settings ranges (ack window 1 to 10 minutes)
ALTER TABLE user_settings
  ADD CONSTRAINT cancel_window_positive CHECK (cancel_window_s > 0),
  ADD CONSTRAINT ack_window_range CHECK (ack_window_s BETWEEN 60 AND 600),
  ADD CONSTRAINT grace_positive CHECK (grace_s > 0);

-- 5. Contacts: priority 1..5 and at most 5 contacts per user
ALTER TABLE contacts
  ADD CONSTRAINT contact_priority_range CHECK (priority BETWEEN 1 AND 5);

CREATE FUNCTION enforce_max_contacts() RETURNS trigger AS $$
BEGIN
  IF (SELECT count(*) FROM contacts WHERE user_id = NEW.user_id) >= 5 THEN
    RAISE EXCEPTION 'contact limit reached (max 5 per user)';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER contacts_max_5
  BEFORE INSERT ON contacts
  FOR EACH ROW EXECUTE FUNCTION enforce_max_contacts();

-- 6. Escalation level and location sanity
ALTER TABLE escalation_steps
  ADD CONSTRAINT step_level_positive CHECK (level >= 1);

ALTER TABLE location_points
  ADD CONSTRAINT lat_range CHECK (lat BETWEEN -90 AND 90),
  ADD CONSTRAINT lng_range CHECK (lng BETWEEN -180 AND 180),
  ADD CONSTRAINT accuracy_non_negative CHECK (accuracy_m IS NULL OR accuracy_m >= 0);
-- CreateEnum
CREATE TYPE "alert_status" AS ENUM ('PENDING', 'DISPATCHED', 'ESCALATING', 'ACKNOWLEDGED', 'RESOLVED', 'CANCELLED', 'UNACKNOWLEDGED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "trigger_type" AS ENUM ('VOICE', 'MANUAL', 'SAFE_WALK_EXPIRED', 'SILENT', 'DURESS');

-- CreateEnum
CREATE TYPE "walk_status" AS ENUM ('ACTIVE', 'GRACE', 'ALERTED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "consent_status" AS ENUM ('PENDING', 'ACCEPTED', 'OPTED_OUT');

-- CreateEnum
CREATE TYPE "otp_purpose" AS ENUM ('SIGNUP', 'PASSWORD_RESET');

-- CreateEnum
CREATE TYPE "run_status" AS ENUM ('RUNNING', 'ACKNOWLEDGED', 'EXHAUSTED', 'STOPPED');

-- CreateEnum
CREATE TYPE "step_outcome" AS ENUM ('ACKNOWLEDGED', 'DECLINED', 'NO_RESPONSE', 'FAILED');

-- CreateEnum
CREATE TYPE "link_scope" AS ENUM ('ALERT', 'WALK', 'CONSENT');

-- CreateEnum
CREATE TYPE "delivery_channel" AS ENUM ('SMS', 'PUSH');

-- CreateEnum
CREATE TYPE "delivery_status" AS ENUM ('QUEUED', 'SENT', 'DELIVERED', 'FAILED');

-- CreateEnum
CREATE TYPE "owner_type" AS ENUM ('USER', 'CONTACT');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phone_e164" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "phone_verified_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_settings" (
    "user_id" UUID NOT NULL,
    "cancel_window_s" INTEGER NOT NULL DEFAULT 10,
    "ack_window_s" INTEGER NOT NULL DEFAULT 120,
    "grace_s" INTEGER NOT NULL DEFAULT 60,
    "alarm_during_countdown" BOOLEAN NOT NULL DEFAULT true,
    "notify_together" BOOLEAN NOT NULL DEFAULT true,
    "safe_phrase" TEXT,

    CONSTRAINT "user_settings_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "otp_challenges" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phone_e164" TEXT NOT NULL,
    "purpose" "otp_purpose" NOT NULL,
    "code_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consumed_at" TIMESTAMPTZ(3),

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contacts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone_e164" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "consent_status" "consent_status" NOT NULL DEFAULT 'PENDING',
    "opted_out_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alerts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "client_request_id" TEXT NOT NULL,
    "trigger_type" "trigger_type" NOT NULL,
    "status" "alert_status" NOT NULL DEFAULT 'PENDING',
    "dispatch_at" TIMESTAMPTZ(3) NOT NULL,
    "resolved_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alert_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "alert_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "data" JSONB,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alert_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "escalation_runs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "alert_id" UUID NOT NULL,
    "current_level" INTEGER NOT NULL DEFAULT 1,
    "status" "run_status" NOT NULL DEFAULT 'RUNNING',
    "next_check_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "escalation_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "escalation_steps" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "alert_id" UUID NOT NULL,
    "contact_id" UUID NOT NULL,
    "level" INTEGER NOT NULL,
    "notified_at" TIMESTAMPTZ(3),
    "acked_at" TIMESTAMPTZ(3),
    "outcome" "step_outcome",

    CONSTRAINT "escalation_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "safe_walk_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "status" "walk_status" NOT NULL DEFAULT 'ACTIVE',
    "label" TEXT,
    "share_location" BOOLEAN NOT NULL DEFAULT false,
    "contact_ids" UUID[],
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "grace_s" INTEGER NOT NULL DEFAULT 60,
    "extension_count" INTEGER NOT NULL DEFAULT 0,
    "alert_id" UUID,
    "ended_at" TIMESTAMPTZ(3),

    CONSTRAINT "safe_walk_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tracking_links" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "token_hash" TEXT NOT NULL,
    "scope" "link_scope" NOT NULL,
    "alert_id" UUID,
    "walk_id" UUID,
    "contact_id" UUID,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tracking_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "location_points" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "alert_id" UUID,
    "walk_id" UUID,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "accuracy_m" DOUBLE PRECISION,
    "recorded_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "location_points_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_deliveries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "step_id" UUID,
    "channel" "delivery_channel" NOT NULL,
    "status" "delivery_status" NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "provider_msg_id" TEXT,
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "push_subscriptions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_type" "owner_type" NOT NULL,
    "owner_id" UUID NOT NULL,
    "endpoint" TEXT NOT NULL,
    "keys" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "version" TEXT NOT NULL,
    "accepted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_e164_key" ON "users"("phone_e164");

-- CreateIndex
CREATE INDEX "otp_challenges_phone_e164_created_at_idx" ON "otp_challenges"("phone_e164", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "contacts_user_id_priority_idx" ON "contacts"("user_id", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "contacts_user_id_phone_e164_key" ON "contacts"("user_id", "phone_e164");

-- CreateIndex
CREATE UNIQUE INDEX "alerts_client_request_id_key" ON "alerts"("client_request_id");

-- CreateIndex
CREATE INDEX "alerts_user_id_status_idx" ON "alerts"("user_id", "status");

-- CreateIndex
CREATE INDEX "alert_events_alert_id_at_idx" ON "alert_events"("alert_id", "at");

-- CreateIndex
CREATE UNIQUE INDEX "escalation_runs_alert_id_key" ON "escalation_runs"("alert_id");

-- CreateIndex
CREATE INDEX "escalation_runs_status_next_check_at_idx" ON "escalation_runs"("status", "next_check_at");

-- CreateIndex
CREATE UNIQUE INDEX "escalation_steps_alert_id_contact_id_level_key" ON "escalation_steps"("alert_id", "contact_id", "level");

-- CreateIndex
CREATE INDEX "safe_walk_sessions_status_expires_at_idx" ON "safe_walk_sessions"("status", "expires_at");

-- CreateIndex
CREATE INDEX "safe_walk_sessions_user_id_idx" ON "safe_walk_sessions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "tracking_links_token_hash_key" ON "tracking_links"("token_hash");

-- CreateIndex
CREATE INDEX "tracking_links_alert_id_idx" ON "tracking_links"("alert_id");

-- CreateIndex
CREATE INDEX "tracking_links_walk_id_idx" ON "tracking_links"("walk_id");

-- CreateIndex
CREATE INDEX "location_points_alert_id_recorded_at_idx" ON "location_points"("alert_id", "recorded_at");

-- CreateIndex
CREATE INDEX "location_points_walk_id_recorded_at_idx" ON "location_points"("walk_id", "recorded_at");

-- CreateIndex
CREATE INDEX "location_points_recorded_at_idx" ON "location_points"("recorded_at");

-- CreateIndex
CREATE UNIQUE INDEX "notification_deliveries_idempotency_key_key" ON "notification_deliveries"("idempotency_key");

-- CreateIndex
CREATE INDEX "notification_deliveries_step_id_idx" ON "notification_deliveries"("step_id");

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "push_subscriptions_owner_type_owner_id_idx" ON "push_subscriptions"("owner_type", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "consents_user_id_version_key" ON "consents"("user_id", "version");

-- AddForeignKey
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alert_events" ADD CONSTRAINT "alert_events_alert_id_fkey" FOREIGN KEY ("alert_id") REFERENCES "alerts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "safe_walk_sessions" ADD CONSTRAINT "safe_walk_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "location_points" ADD CONSTRAINT "location_points_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consents" ADD CONSTRAINT "consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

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
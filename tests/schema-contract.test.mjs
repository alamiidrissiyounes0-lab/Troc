import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const schema = await readFile(new URL('../database/migrations/001_core_schema.sql', import.meta.url), 'utf8');
const reservation = await readFile(new URL('../database/migrations/002_atomic_listing_reservation.sql', import.meta.url), 'utf8');

test('schema contains core account, profile and listing tables', () => {
  for (const name of ['users', 'profiles', 'professional_accounts', 'listings', 'listing_photos'])
    assert.match(schema, new RegExp(`CREATE TABLE ${name}\\b`));
});

test('exchange schema supports direct and circular exchanges with up to four participants', () => {
  assert.match(schema, /'DIRECT','CIRCULAR'/);
  assert.match(schema, /participant_order BETWEEN 1 AND 4/);
  assert.match(schema, /consented_at/);
  assert.match(schema, /completion_confirmed_at/);
});

test('unique listing reservation prevents concurrent active reservations', () => {
  assert.match(schema, /listing_id uuid PRIMARY KEY REFERENCES listings\(id\)/);
  assert.match(schema, /CREATE TABLE listing_reservations/);
});

test('atomic reservation locks rows and rejects unavailable listings', () => {
  assert.match(reservation, /FOR UPDATE/);
  assert.match(reservation, /ORDER BY l\.id FOR UPDATE OF l/);
  assert.match(reservation, /LISTING_NOT_AVAILABLE/);
  assert.match(reservation, /INSERT INTO listing_reservations/);
});

test('reservation records an audit event and updates listing state', () => {
  assert.match(reservation, /SET status = 'RESERVED'/);
  assert.match(reservation, /LISTINGS_RESERVED/);
});

const photoMetadata = await readFile(new URL('../database/migrations/011_listing_photo_metadata.sql', import.meta.url), 'utf8');
test('photo metadata migration restricts formats, size and moderation states', () => {
  assert.match(photoMetadata, /image\/jpeg/);
  assert.match(photoMetadata, /image\/png/);
  assert.match(photoMetadata, /image\/webp/);
  assert.match(photoMetadata, /8388608/);
  assert.match(photoMetadata, /'PENDING','APPROVED','REJECTED'/);
  assert.match(photoMetadata, /listing_photos_listing_moderation_idx/);
});


const moderationMigration = await readFile(new URL('../database/migrations/013_photo_moderation_admin.sql', import.meta.url), 'utf8');
test('admin moderation migration defaults accounts to MEMBER and records moderator decisions', () => {
  assert.match(moderationMigration, /role text NOT NULL DEFAULT 'MEMBER'/);
  assert.match(moderationMigration, /role IN \('MEMBER','ADMIN'\)/);
  assert.match(moderationMigration, /listing_photo_moderation_events/);
  assert.match(moderationMigration, /moderator_user_id uuid NOT NULL REFERENCES users\(id\)/);
  assert.match(moderationMigration, /decision IN \('APPROVED','REJECTED'\)/);
});

const communityMigration = await readFile(new URL('../database/migrations/014_community_safety.sql', import.meta.url), 'utf8');
test('community safety migration constrains blocks, reports and admin audit decisions', () => {
  assert.match(communityMigration, /CREATE TABLE user_blocks/);
  assert.match(communityMigration, /blocker_user_id <> blocked_user_id/);
  assert.match(communityMigration, /CREATE TABLE user_reports/);
  assert.match(communityMigration, /target_type IN \('LISTING','USER'\)/);
  assert.match(communityMigration, /CHECK \(target_user_id IS NULL OR target_user_id <> reporter_user_id\)/);
  assert.match(communityMigration, /CREATE TABLE user_report_events/);
  assert.match(communityMigration, /decision IN \('REVIEWED','DISMISSED','ACTION_TAKEN'\)/);
});

const pgExchangeWorkflow = await readFile(new URL('../src/repositories/postgres-exchange-workflow.js', import.meta.url), 'utf8');
test('PostgreSQL exchange workflow serializes block and exchange operations per participant pair', () => {
  assert.ok((pgExchangeWorkflow.match(/FROM user_blocks b/g) ?? []).length >= 4);
  assert.match(pgExchangeWorkflow, /PARTICIPANTS_BLOCKED/);
  assert.match(pgExchangeWorkflow, /JOIN exchange_participants p1/);
  assert.match(pgExchangeWorkflow, /JOIN exchange_participants p2/);
  assert.match(pgExchangeWorkflow, /pg_advisory_xact_lock\(hashtextextended/);
  assert.match(pgExchangeWorkflow, /lockParticipantPairs\(client, participantIds\)/);
  assert.match(pgExchangeWorkflow, /lockParticipantPairs\(client, ids\)/);
});

const messagingMigration = await readFile(new URL('../database/migrations/015_exchange_messaging.sql', import.meta.url), 'utf8');
test('exchange messaging migration binds every message to a participant and indexes its timeline', () => {
  assert.match(messagingMigration, /CREATE TABLE exchange_messages/);
  assert.match(messagingMigration, /FOREIGN KEY \(exchange_id, sender_user_id\)/);
  assert.match(messagingMigration, /REFERENCES exchange_participants\(exchange_id, user_id\)/);
  assert.match(messagingMigration, /length\(btrim\(body\)\) BETWEEN 1 AND 4000/);
  assert.match(messagingMigration, /exchange_messages_timeline_idx/);
});

const messageReadsMigration = await readFile(new URL('../database/migrations/016_exchange_message_reads.sql', import.meta.url), 'utf8');
test('message read receipts are unique per participant and constrained to the exchange', () => {
  assert.match(messageReadsMigration, /CREATE TABLE exchange_message_reads/);
  assert.match(messageReadsMigration, /PRIMARY KEY \(message_id, user_id\)/);
  assert.match(messageReadsMigration, /FOREIGN KEY \(exchange_id, message_id\)/);
  assert.match(messageReadsMigration, /FOREIGN KEY \(exchange_id, user_id\)/);
});

test('admin role audit migration records bootstrap grants without a public role-management endpoint', async () => {
  const { readFile } = await import('node:fs/promises');
  const migration = await readFile(new URL('../database/migrations/017_admin_role_audit.sql', import.meta.url), 'utf8');
  assert.match(migration, /CREATE TABLE admin_role_events/);
  assert.match(migration, /target_user_id uuid NOT NULL REFERENCES users\(id\)/);
  assert.match(migration, /actor_user_id uuid REFERENCES users\(id\)/);
  assert.match(migration, /BOOTSTRAP_GRANTED/);
});

test('admin account status changes have durable audit records and restrict actions to members', async () => {
  const migration = await readFile(new URL('../database/migrations/018_admin_account_audit.sql', import.meta.url), 'utf8');
  const repository = await readFile(new URL('../src/repositories/postgres-auth-repository.js', import.meta.url), 'utf8');
  assert.match(migration, /CREATE TABLE admin_account_events/);
  assert.match(migration, /CHECK \(action IN \('SUSPENDED','REACTIVATED'\)\)/);
  assert.match(repository, /pg_advisory_xact_lock\(hashtext\('troc-admin-account-status'\)\)/);
  assert.match(repository, /target\.rows\[0\]\.role === 'ADMIN'/);
  assert.match(repository, /INSERT INTO admin_account_events/);
});


const notificationPreferencesMigration = await readFile(new URL('../database/migrations/019_notification_preferences.sql', import.meta.url), 'utf8');
test('notification preferences default optional categories off and preserve a mandatory security channel', () => {
  assert.match(notificationPreferencesMigration, /messages_enabled boolean NOT NULL DEFAULT true/);
  assert.match(notificationPreferencesMigration, /exchange_updates_enabled boolean NOT NULL DEFAULT true/);
  assert.match(notificationPreferencesMigration, /community_updates_enabled boolean NOT NULL DEFAULT false/);
  assert.match(notificationPreferencesMigration, /marketing_enabled boolean NOT NULL DEFAULT false/);
  assert.match(notificationPreferencesMigration, /'SUPPRESSED'/);
});

const notificationMaintenance = await readFile(new URL('../src/repositories/postgres-exchange-maintenance.js', import.meta.url), 'utf8');
test('PostgreSQL notification worker evaluates recipient preferences and suppresses disabled categories', () => {
  assert.match(notificationMaintenance, /SECURITY_%' THEN true/);
  assert.match(notificationMaintenance, /messages_enabled/);
  assert.match(notificationMaintenance, /exchange_updates_enabled/);
  assert.match(notificationMaintenance, /status='SUPPRESSED'/);
});

const listingModesMigration = await readFile(new URL('../database/migrations/024_listing_modes.sql', import.meta.url), 'utf8');
test('listing modes distinguish exchange, unconditional donation and goods lent for a service', () => {
  assert.match(listingModesMigration, /'EXCHANGE','DONATION','LOAN_FOR_SERVICE'/);
  assert.match(listingModesMigration, /listing_type = 'GOODS'/);
  assert.match(listingModesMigration, /loan_service_description/);
  assert.match(listingModesMigration, /length\(btrim\(loan_service_description\)\) BETWEEN 10 AND 1000/);
});

const swapEmbeddingsMigration = await readFile(new URL('../database/migrations/036_swap_listing_embeddings.sql', import.meta.url), 'utf8');
test('semantic SWAP migration stores private offer and need vectors with a fixed model dimension', () => {
  assert.match(swapEmbeddingsMigration, /CREATE EXTENSION IF NOT EXISTS vector/);
  assert.match(swapEmbeddingsMigration, /CREATE TABLE swap_listing_embeddings/);
  assert.match(swapEmbeddingsMigration, /listing_id uuid PRIMARY KEY REFERENCES listings\(id\) ON DELETE CASCADE/);
  assert.match(swapEmbeddingsMigration, /offer_embedding vector\(1536\) NOT NULL/);
  assert.match(swapEmbeddingsMigration, /need_embedding vector\(1536\) NOT NULL/);
  assert.match(swapEmbeddingsMigration, /embedding_model text NOT NULL DEFAULT 'text-embedding-3-small'/);
  assert.match(swapEmbeddingsMigration, /embedding_dimensions smallint NOT NULL DEFAULT 1536/);
  assert.match(swapEmbeddingsMigration, /content_fingerprint char\(64\)/);
  assert.match(swapEmbeddingsMigration, /swap_listing_embeddings_model_idx/);
  assert.match(swapEmbeddingsMigration, /never exposed to mobile clients/i);
});

const listingWantedFieldsMigration = await readFile(new URL('../database/migrations/037_listing_wanted_fields.sql', import.meta.url), 'utf8');
test('SWAP listings persist explicit wanted item fields separately from the offered description', () => {
  assert.match(listingWantedFieldsMigration, /ADD COLUMN wanted_title varchar\(140\)/);
  assert.match(listingWantedFieldsMigration, /ADD COLUMN wanted_description varchar\(2000\)/);
  assert.match(listingWantedFieldsMigration, /Explicit requested item\/service title/);
  assert.match(listingWantedFieldsMigration, /never used as offered-item description/);
});

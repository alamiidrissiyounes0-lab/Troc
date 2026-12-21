/** Build a read-only migration plan and detect checksum drift. */
export function buildMigrationPlan(migrations, appliedRows) {
  const applied = new Map((appliedRows ?? []).map(row => [row.version, row.checksum]));
  const pending = [];
  const drift = [];
  for (const migration of [...(migrations ?? [])].sort((a, b) => a.version.localeCompare(b.version))) {
    const knownChecksum = applied.get(migration.version);
    if (knownChecksum === undefined) pending.push(migration.version);
    else if (knownChecksum !== migration.checksum) drift.push(migration.version);
  }
  const knownVersions = new Set((migrations ?? []).map(m => m.version));
  const unknownApplied = [...applied.keys()].filter(version => !knownVersions.has(version)).sort();
  return { safe: drift.length === 0 && unknownApplied.length === 0, pending, drift, unknownApplied };
}

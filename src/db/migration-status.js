export function compareMigrationStatus(localMigrations, appliedRows) {
  const applied = new Map(appliedRows.map(row => [row.version, row.checksum]));
  const localNames = new Set(localMigrations.map(item => item.version));
  const pending = [];
  const drift = [];
  for (const migration of localMigrations) {
    const checksum = applied.get(migration.version);
    if (checksum === undefined) pending.push(migration.version);
    else if (checksum !== migration.checksum) drift.push(migration.version);
  }
  const unknownApplied = [...applied.keys()].filter(version => !localNames.has(version)).sort();
  return { total: localMigrations.length, applied: localMigrations.length - pending.length - drift.length, pending, drift, unknownApplied, healthy: pending.length === 0 && drift.length === 0 && unknownApplied.length === 0 };
}

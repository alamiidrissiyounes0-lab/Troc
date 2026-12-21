/** Remove the outer transaction wrappers while preserving leading SQL comments. */
export function stripMigrationTransactionWrappers(sql) {
  const withoutBegin = sql.replace(
    /^((?:\s*--[^\r\n]*(?:\r?\n|$)|\s*\/\*[\s\S]*?\*\/\s*)*)\s*BEGIN\s*;\s*/i,
    '$1'
  );
  return withoutBegin.replace(/\s*COMMIT\s*;\s*$/i, '');
}

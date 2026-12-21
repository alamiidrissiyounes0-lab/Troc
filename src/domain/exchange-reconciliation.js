const TRANSFER_STATES = new Set(['PENDING', 'HANDED_OVER', 'RECEIVED', 'DISPUTED']);

/** Build an administrative, read-only snapshot; it never decides who is right. */
export function buildExchangeReconciliation(exchange) {
  if (!exchange || typeof exchange !== 'object' || !exchange.id) throw new Error('EXCHANGE_NOT_FOUND');
  if (exchange.state !== 'DISPUTED') throw new Error('DISPUTE_NOT_OPEN');
  const participants = Array.isArray(exchange.participantIds) ? exchange.participantIds : [];
  const transfers = Array.isArray(exchange.transfers) ? exchange.transfers : [];
  const normalized = transfers.map((transfer, index) => {
    if (!TRANSFER_STATES.has(transfer.status)) throw new Error('UNKNOWN_TRANSFER_STATE');
    return {
      listingId: transfer.listingId ?? exchange.listingAssignments?.[index]?.listingId ?? null,
      offeredByUserId: transfer.offeredByUserId ?? null,
      recipientUserId: transfer.recipientUserId ?? null,
      status: transfer.status,
      handedOverAt: transfer.handedOverAt ?? null,
      receivedAt: transfer.receivedAt ?? null,
      disputedAt: transfer.disputedAt ?? null
    };
  });
  const byStatus = Object.fromEntries([...TRANSFER_STATES].map(status => [status, normalized.filter(row => row.status === status).length]));
  const incomplete = normalized.filter(row => row.status !== 'RECEIVED');
  return {
    exchangeId: exchange.id,
    state: exchange.state,
    openedByUserId: exchange.dispute?.openedByUserId ?? null,
    openedAt: exchange.dispute?.openedAt ?? null,
    participantIds: [...participants],
    transfers: normalized,
    summary: { total: normalized.length, ...byStatus, fullyReceived: normalized.length > 0 && incomplete.length === 0 },
    requiresManualReview: normalized.some(row => row.status !== 'PENDING'),
    generatedAt: new Date().toISOString()
  };
}

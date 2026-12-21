import { validateExchangeProposal, validateDisputeReason, canConsent, canConfirmCompletion, allParticipantsConsented, allParticipantsConfirmed, assignExchangeRecipients } from '../domain/exchange-workflow.js';

export function attachMemoryExchangeWorkflow(repository, seed = {}) {
  const exchanges = repository.workflowExchangeStore ?? new Map();
  for (const item of seed.exchanges ?? []) exchanges.set(item.id, structuredClone(item));
  const listings = new Map((seed.listings ?? []).map(x => [x.id, structuredClone(x)]));
  const termsVersions = new Map();
  // Mirror PostgreSQL migration 009 in development: one live exchange per listing.
  const activeListingClaims = new Map();
  for (const exchange of exchanges.values()) {
    if (['PROPOSED','NEGOTIATING','ACCEPTED','IN_PROGRESS','DISPUTED'].includes(exchange.state)) {
      for (const assignment of exchange.listingAssignments ?? []) {
        const previous = activeListingClaims.get(assignment.listingId);
        if (previous && previous !== exchange.id) throw new Error('SEED_LISTING_ALREADY_CLAIMED');
        activeListingClaims.set(assignment.listingId, exchange.id);
      }
    }
  }
  const releaseClaims = (exchange) => {
    for (const assignment of exchange.listingAssignments ?? []) {
      if (activeListingClaims.get(assignment.listingId) === exchange.id) activeListingClaims.delete(assignment.listingId);
    }
  };
  repository.notificationOutboxStore ??= [];
  const enqueueTransferUpdate = (exchange, actorUserId, event, listingId, at) => {
    for (const userId of exchange.participantIds ?? []) {
      if (userId === actorUserId) continue;
      repository.notificationOutboxStore.push({
        userId, eventType: 'EXCHANGE_UPDATED',
        payload: { exchangeId: exchange.id, event, listingId, actorUserId },
        status: 'PENDING', createdAt: at
      });
    }
  };
  // The main memory repository owns its listing state; use its methods through a narrow adapter.
  const getListing = repository.getListing?.bind(repository);
  const setListingStatus = repository.setListingStatus?.bind(repository);
  const assertActiveExchangeParticipants = async (participantIds) => {
    if (!repository.isUserActive) return;
    for (const participantId of participantIds) {
      if (!(await repository.isUserActive(participantId))) throw new Error('EXCHANGE_PARTICIPANT_ACCOUNT_NOT_ACTIVE');
    }
  };
  const assertNoBlockedParticipants = async (participantIds) => {
    for (let i = 0; i < participantIds.length; i++) for (let j = i + 1; j < participantIds.length; j++) {
      if (await repository.isBlockedEitherDirection?.(participantIds[i], participantIds[j])) throw new Error('PARTICIPANTS_BLOCKED');
    }
  };
  return Object.assign(repository, {
    async expireDueExchanges({ limit = 100, now = new Date() } = {}) {
      const due = [...exchanges.values()]
        .filter(x => ['PROPOSED','NEGOTIATING','ACCEPTED'].includes(x.state) && x.expiresAt && Date.parse(x.expiresAt) <= new Date(now).getTime())
        .sort((a,b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt))
        .slice(0, Math.max(1, Math.min(500, Number(limit) || 100)));
      for (const x of due) {
        releaseClaims(x);
        for (const assignment of x.listingAssignments ?? []) {
          const listing = getListing ? await getListing(assignment.listingId) : listings.get(assignment.listingId);
          if (listing?.status === 'RESERVED') {
            if (setListingStatus) await setListingStatus(assignment.listingId, assignment.offeredByUserId, 'PUBLISHED');
            else listing.status = 'PUBLISHED';
          }
        }
        x.state = 'CANCELLED';
        const at = new Date(now).toISOString();
        x.events ??= [];
        x.events.push({ type: 'EXCHANGE_EXPIRED', actorId: null, at });
      }
      return { expiredCount: due.length, exchangeIds: due.map(x => x.id) };
    },
    async createExchange(initiatorUserId, input) {
      const checked = validateExchangeProposal({ initiatorUserId, ...input });
      if (!checked.valid) throw new Error(checked.code);
      await assertNoBlockedParticipants(checked.participantIds);
      for (const participantId of checked.participantIds) if (repository.isUserActive && !(await repository.isUserActive(participantId))) throw new Error('PARTICIPANT_ACCOUNT_NOT_ACTIVE');
      const listingRows = [];
      for (const assignment of input.listings) {
        if (activeListingClaims.has(assignment.listingId)) throw new Error('LISTING_ALREADY_CLAIMED');
        const listing = getListing ? await getListing(assignment.listingId) : listings.get(assignment.listingId);
        if (!listing || listing.status !== 'PUBLISHED' || listing.ownerUserId !== assignment.offeredByUserId) throw new Error('LISTING_NOT_AVAILABLE_OR_NOT_OWNED');
        if ((listing.listingMode ?? 'EXCHANGE') !== 'EXCHANGE') throw new Error('LISTING_MODE_NOT_EXCHANGE');
        if (repository.isUserActive && !(await repository.isUserActive(listing.ownerUserId))) throw new Error('LISTING_OWNER_ACCOUNT_NOT_ACTIVE');
        listingRows.push(listing);
      }
      const id = `exc_${exchanges.size + 1}`;
      const exchange = { id, initiatorUserId, state: 'PROPOSED', exchangeType: checked.exchangeType, terms: input.terms ?? null, participantIds: checked.participantIds, participants: checked.participantIds.map((userId, i) => ({ userId, order: i + 1 })), listingAssignments: assignExchangeRecipients(checked.participantIds, input.listings), transfers: assignExchangeRecipients(checked.participantIds, input.listings).map(a => ({ listingId: a.listingId, offeredByUserId: a.offeredByUserId, recipientUserId: a.recipientUserId, status: 'PENDING', handedOverAt: null, receivedAt: null })), consents: { [initiatorUserId]: true }, completionConfirmations: {}, readinessConfirmations: {}, events: [{ type: 'EXCHANGE_CREATED', actorId: initiatorUserId, at: new Date().toISOString() }], createdAt: new Date().toISOString() };
      exchange.expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
      exchange.termsVersion = 1;
      termsVersions.set(id, [{ version: 1, terms: exchange.terms, listings: structuredClone(exchange.listingAssignments), proposerUserId: initiatorUserId, createdAt: new Date().toISOString() }]);
      for (const assignment of exchange.listingAssignments) activeListingClaims.set(assignment.listingId, id);
      exchanges.set(id, exchange); return structuredClone(exchange);
    },
    async getWorkflowExchange(id) { const x = exchanges.get(id); return x ? structuredClone(x) : null; },
    async listMyWorkflowExchanges(actorUserId) {
      const mine = [...exchanges.values()].filter(x => x.participantIds.includes(actorUserId)).sort((a,b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
      const output = [];
      for (const exchange of mine) {
        const copy = structuredClone(exchange);
        copy.readinessConfirmations ??= {};
        copy.listingAssignments = await Promise.all((copy.listingAssignments ?? []).map(async assignment => {
          const listing = getListing ? await getListing(assignment.listingId) : listings.get(assignment.listingId);
          return { ...assignment, title: listing?.title ?? null, city: listing?.city ?? null, listingType: listing?.listingType ?? null };
        }));
        output.push(copy);
      }
      return output;
    },
    async getExchangeTermsHistory(id, actorUserId) {
      const x = exchanges.get(id);
      if (!x || !x.participantIds.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      return structuredClone(termsVersions.get(id) ?? []);
    },
    async reviseExchange(id, actorUserId, revision) {
      const x = exchanges.get(id);
      if (!x) throw new Error('EXCHANGE_NOT_FOUND');
      if (!x.participantIds.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      await assertActiveExchangeParticipants(x.participantIds);
      await assertNoBlockedParticipants(x.participantIds);
      if (!['PROPOSED','NEGOTIATING','ACCEPTED'].includes(x.state)) throw new Error('REVISION_NOT_ALLOWED');
      if (Date.now() > Date.parse(x.expiresAt)) { await this.cancelExchange(id, actorUserId); throw new Error('EXCHANGE_EXPIRED'); }
      const nextTerms = Object.hasOwn(revision ?? {}, 'terms') ? revision.terms : x.terms;
      const nextAssignments = assignExchangeRecipients(x.participantIds, Object.hasOwn(revision ?? {}, 'listings') ? revision.listings : x.listingAssignments);
      if (typeof nextTerms !== 'string' && nextTerms !== null) throw new Error('INVALID_TERMS');
      if (nextTerms && nextTerms.length > 3000) throw new Error('TERMS_TOO_LONG');
      const checked = validateExchangeProposal({ initiatorUserId: x.initiatorUserId, participantIds: x.participantIds, listings: nextAssignments });
      if (!checked.valid) throw new Error(checked.code);
      const currentIds = new Set(x.listingAssignments.map(a => a.listingId));
      for (const a of nextAssignments) {
        const listing = getListing ? await getListing(a.listingId) : listings.get(a.listingId);
        const reservedByThis = currentIds.has(a.listingId) && listing?.status === 'RESERVED';
        if (!listing || listing.ownerUserId !== a.offeredByUserId || (listing.status !== 'PUBLISHED' && !reservedByThis)) throw new Error('LISTING_NOT_AVAILABLE_OR_NOT_OWNED');
        if ((listing.listingMode ?? 'EXCHANGE') !== 'EXCHANGE') throw new Error('LISTING_MODE_NOT_EXCHANGE');
      }
      for (const a of nextAssignments) {
        const claimant = activeListingClaims.get(a.listingId);
        if (claimant && claimant !== id) throw new Error('LISTING_ALREADY_CLAIMED');
      }
      if (x.state === 'ACCEPTED') for (const a of x.listingAssignments) {
        const l = getListing ? await getListing(a.listingId) : listings.get(a.listingId);
        if (l?.status === 'RESERVED') {
          if (setListingStatus) await setListingStatus(a.listingId, a.offeredByUserId, 'PUBLISHED');
          else l.status = 'PUBLISHED';
        }
      }
      releaseClaims(x);
      for (const a of nextAssignments) activeListingClaims.set(a.listingId, id);
      x.terms = nextTerms;
      x.listingAssignments = structuredClone(nextAssignments);
      x.transfers = nextAssignments.map(a => ({ listingId: a.listingId, offeredByUserId: a.offeredByUserId, recipientUserId: a.recipientUserId, status: 'PENDING', handedOverAt: null, receivedAt: null }));
      x.consents = {};
      x.readinessConfirmations = {};
      x.state = 'NEGOTIATING';
      x.termsVersion = (x.termsVersion ?? 1) + 1;
      const version = { version: x.termsVersion, terms: x.terms, listings: structuredClone(x.listingAssignments), proposerUserId: actorUserId, createdAt: new Date().toISOString() };
      termsVersions.get(id).push(version);
      x.expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
      x.events.push({ type: 'EXCHANGE_REVISED', actorId: actorUserId, version: x.termsVersion, at: version.createdAt });
      return structuredClone(x);
    },
    async consentExchange(id, actorUserId, consent) {
      const x = exchanges.get(id); const check = canConsent(x, actorUserId); if (!check.allowed) throw new Error(check.code);
      if (x.expiresAt && Date.now() > Date.parse(x.expiresAt)) { await this.cancelExchange(id, actorUserId); throw new Error('EXCHANGE_EXPIRED'); }
      if (consent !== true) throw new Error('EXPLICIT_CONSENT_REQUIRED');
      await assertActiveExchangeParticipants(x.participantIds);
      await assertNoBlockedParticipants(x.participantIds);
      if (x.consents?.[actorUserId] === true) return structuredClone(x);
      const nextConsents = { ...x.consents, [actorUserId]: true };
      const all = x.participantIds.every(id => nextConsents[id] === true);
      if (all) {
        for (const a of x.listingAssignments) {
          const listing = getListing ? await getListing(a.listingId) : listings.get(a.listingId);
          if (!listing || listing.status !== 'PUBLISHED') throw new Error('LISTING_NOT_AVAILABLE');
        }
      }
      // Commit in-memory state only after every listing has passed availability checks.
      x.consents = nextConsents;
      x.state = all ? 'ACCEPTED' : 'NEGOTIATING';
      x.events.push({ type: 'PARTICIPANT_CONSENTED', actorId: actorUserId, at: new Date().toISOString() });
      if (all) {
        for (const a of x.listingAssignments) {
          if (setListingStatus) await setListingStatus(a.listingId, a.offeredByUserId, 'RESERVED');
          else listings.get(a.listingId).status = 'RESERVED';
        }
        x.events.push({ type: 'LISTINGS_RESERVED', actorId: actorUserId, count: x.listingAssignments.length, at: new Date().toISOString() });
      }
      return structuredClone(x);
    },
    async startExchange(id, actorUserId) {
      const x = exchanges.get(id); if (!x || !x.participantIds.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      if (x.expiresAt && Date.now() >= Date.parse(x.expiresAt) && ['PROPOSED','NEGOTIATING','ACCEPTED'].includes(x.state)) {
        await this.expireDueExchanges({ now: new Date(), limit: 500 });
        throw new Error('EXCHANGE_EXPIRED');
      }
      if (!['ACCEPTED','IN_PROGRESS'].includes(x.state) || !allParticipantsConsented(x)) throw new Error('ALL_CONSENTS_REQUIRED');
      await assertActiveExchangeParticipants(x.participantIds);
      await assertNoBlockedParticipants(x.participantIds);
      x.readinessConfirmations ??= {};
      const alreadyReady = x.readinessConfirmations[actorUserId] === true;
      if (!alreadyReady) {
        x.readinessConfirmations[actorUserId] = true;
        x.events.push({ type: 'PARTICIPANT_READY', actorId: actorUserId, at: new Date().toISOString() });
      }
      const allReady = x.participantIds.every(userId => x.readinessConfirmations[userId] === true);
      if (allReady && x.state !== 'IN_PROGRESS') {
        x.state = 'IN_PROGRESS';
        x.events.push({ type: 'EXCHANGE_STARTED', actorId: actorUserId, at: new Date().toISOString() });
      }
      return { ...structuredClone(x), allReady, alreadyReady };
    },
    async withdrawExchangeReadiness(id, actorUserId) {
      const x = exchanges.get(id);
      if (!x) throw new Error('EXCHANGE_NOT_FOUND');
      if (!x.participantIds.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      if (x.state !== 'ACCEPTED') throw new Error('READINESS_WITHDRAWAL_CLOSED');
      const hadReadiness = x.readinessConfirmations?.[actorUserId] === true;
      if (hadReadiness) {
        x.readinessConfirmations = {};
        x.events.push({ type: 'READINESS_RESET', actorId: actorUserId, at: new Date().toISOString() });
      }
      return { ...structuredClone(x), readinessReset: hadReadiness };
    },
    async handOverExchangeListing(id, listingId, actorUserId) {
      const x = exchanges.get(id);
      if (!x) throw new Error('EXCHANGE_NOT_FOUND');
      if (x.state !== 'IN_PROGRESS') throw new Error('EXCHANGE_NOT_IN_PROGRESS');
      const transfer = (x.transfers ?? []).find(t => t.listingId === listingId);
      if (!transfer) throw new Error('TRANSFER_NOT_FOUND');
      if (transfer.offeredByUserId !== actorUserId) throw new Error('NOT_TRANSFER_OWNER');
      if (transfer.status !== 'PENDING') throw new Error('TRANSFER_NOT_PENDING');
      transfer.status = 'HANDED_OVER'; transfer.handedOverAt = new Date().toISOString();
      x.events.push({ type: 'LISTING_HANDED_OVER', actorId: actorUserId, data: { listingId }, at: transfer.handedOverAt });
      enqueueTransferUpdate(x, actorUserId, 'LISTING_HANDED_OVER', listingId, transfer.handedOverAt);
      return structuredClone(transfer);
    },
    async confirmExchangeListingReceipt(id, listingId, actorUserId, received, reason = '') {
      const x = exchanges.get(id);
      if (!x) throw new Error('EXCHANGE_NOT_FOUND');
      if (x.state !== 'IN_PROGRESS') throw new Error('EXCHANGE_NOT_IN_PROGRESS');
      const transfer = (x.transfers ?? []).find(t => t.listingId === listingId);
      if (!transfer) throw new Error('TRANSFER_NOT_FOUND');
      if (transfer.recipientUserId !== actorUserId) throw new Error('NOT_TRANSFER_RECIPIENT');
      if (transfer.status !== 'HANDED_OVER') throw new Error('TRANSFER_NOT_HANDED_OVER');
      const at = new Date().toISOString();
      if (received === true) {
        transfer.status = 'RECEIVED'; transfer.receivedAt = at;
        x.events.push({ type: 'LISTING_RECEIVED', actorId: actorUserId, data: { listingId }, at });
        enqueueTransferUpdate(x, actorUserId, 'LISTING_RECEIVED', listingId, at);
        if ((x.transfers ?? []).length && x.transfers.every(t => t.status === 'RECEIVED')) {
          x.state = 'COMPLETED';
          for (const a of x.listingAssignments) {
            if (setListingStatus) await setListingStatus(a.listingId, a.offeredByUserId, 'EXCHANGED');
            else listings.get(a.listingId).status = 'EXCHANGED';
          }
          releaseClaims(x);
          x.events.push({ type: 'EXCHANGE_COMPLETED', actorId: actorUserId, at });
        }
      } else if (received === false) {
        const checked = validateDisputeReason(reason);
        if (!checked.valid) throw new Error(checked.code);
        transfer.status = 'DISPUTED'; transfer.disputedAt = at;
        x.state = 'DISPUTED';
        x.dispute = { openedByUserId: actorUserId, reason: checked.reason, previousState: 'IN_PROGRESS', openedAt: at, listingId };
        x.events.push({ type: 'EXCHANGE_DISPUTED', actorId: actorUserId, data: { reason: checked.reason, previousState: 'IN_PROGRESS', listingId }, at });
        enqueueTransferUpdate(x, actorUserId, 'LISTING_TRANSFER_DISPUTED', listingId, at);
      } else throw new Error('EXPLICIT_RECEIPT_DECISION_REQUIRED');
      return structuredClone(x);
    },
    async confirmExchangeCompletion(id, actorUserId) {
      const x = exchanges.get(id); const check = canConfirmCompletion(x, actorUserId); if (!check.allowed) throw new Error(check.code);
      await assertActiveExchangeParticipants(x.participantIds);
      if (!(x.transfers ?? []).length || !x.transfers.every(t => t.status === 'RECEIVED')) throw new Error('ALL_LISTING_RECEIPTS_REQUIRED');
      const alreadyConfirmed = x.completionConfirmations[actorUserId] === true;
      if (alreadyConfirmed) return { ...structuredClone(x), alreadyConfirmed: true };
      x.completionConfirmations[actorUserId] = true;
      if (allParticipantsConfirmed(x)) {
        x.state = 'COMPLETED';
        for (const a of x.listingAssignments) {
          if (setListingStatus) await setListingStatus(a.listingId, a.offeredByUserId, 'EXCHANGED');
          else listings.get(a.listingId).status = 'EXCHANGED';
        }
        releaseClaims(x);
      }
      x.events.push({ type: 'COMPLETION_CONFIRMED', actorId: actorUserId, at: new Date().toISOString() }); return structuredClone(x);
    },
    async listAdminDisputedExchanges({ limit = 30, offset = 0 } = {}) {
      const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 30));
      const safeOffset = Math.max(0, Number.parseInt(offset, 10) || 0);
      return [...exchanges.values()]
        .filter(x => x.state === 'DISPUTED')
        .sort((a, b) => Date.parse(b.dispute?.openedAt ?? b.updatedAt ?? b.createdAt ?? 0) - Date.parse(a.dispute?.openedAt ?? a.updatedAt ?? a.createdAt ?? 0))
        .slice(safeOffset, safeOffset + safeLimit)
        .map(x => ({ id: x.id, state: x.state, participantIds: [...x.participantIds], openedByUserId: x.dispute?.openedByUserId ?? null, reason: x.dispute?.reason ?? null, openedAt: x.dispute?.openedAt ?? null }));
    },
    async openExchangeDispute(id, actorUserId, reason) {
      const x = exchanges.get(id);
      if (!x) throw new Error('EXCHANGE_NOT_FOUND');
      if (!x.participantIds.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      const checked = validateDisputeReason(reason);
      if (!checked.valid) throw new Error(checked.code);
      if (!['ACCEPTED', 'IN_PROGRESS'].includes(x.state)) throw new Error('DISPUTE_NOT_ALLOWED');
      const previousState = x.state;
      x.state = 'DISPUTED';
      x.dispute = { openedByUserId: actorUserId, reason: checked.reason, previousState, openedAt: new Date().toISOString() };
      x.events.push({ type: 'EXCHANGE_DISPUTED', actorId: actorUserId, data: { reason: checked.reason, previousState: x.dispute.previousState }, at: x.dispute.openedAt });
      return structuredClone(x);
    },
    async resolveExchangeDispute(id, adminUserId, decision, reason) {
      const x = exchanges.get(id);
      if (!x || x.state !== 'DISPUTED') throw new Error('DISPUTE_NOT_OPEN');
      if (!['RESUME', 'CANCEL'].includes(decision)) throw new Error('INVALID_DISPUTE_DECISION');
      const note = typeof reason === 'string' ? reason.trim() : '';
      if (note.length < 10 || note.length > 1000) throw new Error('INVALID_DISPUTE_DECISION_REASON');
      const at = new Date().toISOString();
      if (decision === 'RESUME') {
        const previousState = x.dispute?.previousState;
        if (!['ACCEPTED', 'IN_PROGRESS'].includes(previousState)) throw new Error('DISPUTE_CANNOT_RESUME');
        x.state = previousState;
        if (x.transfers) for (const transfer of x.transfers) if (transfer.status === 'DISPUTED') {
          transfer.status = 'HANDED_OVER'; transfer.disputedAt = null;
        }
      } else {
        // Once a physical handover has begun, cancellation must not republish an item
        // that may already be in another member's possession. Resume or escalate manually.
        if ((x.transfers ?? []).some(transfer => transfer.status !== 'PENDING')) throw new Error('DISPUTE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION');
        for (const a of x.listingAssignments ?? []) {
          const current = getListing ? await getListing(a.listingId) : listings.get(a.listingId);
          if (current?.status === 'RESERVED') {
            if (setListingStatus) await setListingStatus(a.listingId, a.offeredByUserId, 'PUBLISHED');
            else current.status = 'PUBLISHED';
          }
        }
        releaseClaims(x);
        x.state = 'CANCELLED';
      }
      x.events.push({ type: 'EXCHANGE_DISPUTE_RESOLVED', actorId: adminUserId, data: { decision, reason: note }, at });
      for (const userId of x.participantIds ?? []) repository.notificationOutboxStore.push({
        userId, eventType: 'EXCHANGE_UPDATED',
        payload: { exchangeId: x.id, event: 'EXCHANGE_DISPUTE_RESOLVED', decision },
        status: 'PENDING', createdAt: at
      });
      x.dispute.resolvedAt = at; x.dispute.resolvedByUserId = adminUserId; x.dispute.decision = decision; x.dispute.resolutionReason = note;
      return structuredClone(x);
    },
    async rejectExchange(id, actorUserId) {
      const x = exchanges.get(id);
      if (!x) throw new Error('EXCHANGE_NOT_FOUND');
      if (!x.participantIds.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      if (!['PROPOSED', 'NEGOTIATING'].includes(x.state)) throw new Error('EXCHANGE_NOT_REJECTABLE');
      await assertActiveExchangeParticipants(x.participantIds);
      x.state = 'REJECTED';
      releaseClaims(x);
      for (const assignment of x.listingAssignments ?? []) {
        const listing = getListing ? await getListing(assignment.listingId) : listings.get(assignment.listingId);
        if (listing?.status === 'RESERVED') {
          if (setListingStatus) await setListingStatus(assignment.listingId, assignment.offeredByUserId, 'PUBLISHED');
          else listing.status = 'PUBLISHED';
        }
      }
      x.events.push({ type: 'EXCHANGE_REJECTED', actorId: actorUserId, at: new Date().toISOString() });
      return structuredClone(x);
    },
    async cancelExchange(id, actorUserId) {
      const x = exchanges.get(id); if (!x || !x.participantIds.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      if (!['PROPOSED','NEGOTIATING','ACCEPTED','IN_PROGRESS'].includes(x.state)) throw new Error('EXCHANGE_NOT_CANCELLABLE');
      await assertActiveExchangeParticipants(x.participantIds);
      if ((x.transfers ?? []).some(transfer => transfer.status !== 'PENDING')) throw new Error('EXCHANGE_CANCELLATION_REQUIRES_TRANSFER_RECONCILIATION');
      x.state = 'CANCELLED';
      releaseClaims(x);
      for (const a of x.listingAssignments) {
        const current = getListing ? await getListing(a.listingId) : listings.get(a.listingId);
        if (current?.status === 'RESERVED') {
          if (setListingStatus) await setListingStatus(a.listingId, a.offeredByUserId, 'PUBLISHED');
          else listings.get(a.listingId).status = 'PUBLISHED';
        }
      }
      x.events.push({ type: 'EXCHANGE_CANCELLED', actorId: actorUserId, at: new Date().toISOString() }); return structuredClone(x);
    }
  });
}

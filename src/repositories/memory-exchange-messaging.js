import { EventEmitter } from 'node:events';

const SENDABLE_STATES = new Set(['PROPOSED', 'NEGOTIATING', 'ACCEPTED', 'IN_PROGRESS', 'DISPUTED']);

export function attachMemoryExchangeMessaging(repository) {
  if (!repository || !(repository.workflowExchangeStore instanceof Map)) {
    throw new TypeError('MEMORY_EXCHANGE_WORKFLOW_REQUIRED');
  }
  const exchanges = repository.workflowExchangeStore;
  const messages = new Map();
  const reads = new Map();
  const messageEvents = new EventEmitter();
  messageEvents.setMaxListeners(0);
  repository.notificationOutboxStore ??= [];
  let nextId = 1;

  return Object.assign(repository, {
    async subscribeExchangeMessages(exchangeId, actorUserId, listener) {
      const exchange = exchanges.get(exchangeId);
      if (!exchange) throw new Error('EXCHANGE_NOT_FOUND');
      const participants = exchange.participantIds ?? exchange.participants?.map(p => p.userId) ?? [];
      if (!participants.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      if (repository.isUserActive && !(await repository.isUserActive(actorUserId))) throw new Error('ACCOUNT_NOT_ACTIVE');
      if (typeof listener !== 'function') throw new Error('MESSAGE_LISTENER_REQUIRED');
      const eventName = `exchange:${exchangeId}`;
      messageEvents.on(eventName, listener);
      return () => messageEvents.off(eventName, listener);
    },

    async listExchangeMessages(exchangeId, actorUserId, { beforeId = null, limit = 50 } = {}) {
      const exchange = exchanges.get(exchangeId);
      if (!exchange) throw new Error('EXCHANGE_NOT_FOUND');
      if (!(exchange.participantIds ?? exchange.participants?.map(p => p.userId) ?? []).includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      const safeLimit = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 50));
      if (beforeId != null && (!/^\d{1,19}$/.test(String(beforeId)) || BigInt(beforeId) > 9223372036854775807n)) throw new Error('INVALID_MESSAGE_CURSOR');
      const before = beforeId == null ? null : BigInt(beforeId);
      const rows = (messages.get(exchangeId) ?? []).filter(m => before === null || BigInt(m.id) < before).sort((a,b) => b.id - a.id).slice(0, safeLimit);
      return rows.reverse().map(m => structuredClone(m));
    },

    async markExchangeMessagesRead(exchangeId, actorUserId, messageIds) {
      const exchange = exchanges.get(exchangeId);
      if (!exchange) throw new Error('EXCHANGE_NOT_FOUND');
      const participants = exchange.participantIds ?? exchange.participants?.map(p => p.userId) ?? [];
      if (!participants.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      if (!Array.isArray(messageIds) || messageIds.length < 1 || messageIds.length > 100 || messageIds.some(id => !/^\d{1,19}$/.test(String(id)))) throw new Error('INVALID_MESSAGE_IDS');
      const thread = messages.get(exchangeId) ?? [];
      const requested = new Set(messageIds.map(String));
      const matching = thread.filter(message => requested.has(String(message.id)) && message.senderUserId !== actorUserId);
      if (matching.length !== requested.size) throw new Error('MESSAGE_NOT_FOUND');
      const now = new Date().toISOString();
      for (const message of matching) {
        const key = `${exchangeId}:${message.id}:${actorUserId}`;
        if (!reads.has(key)) reads.set(key, { exchangeId, messageId: String(message.id), userId: actorUserId, readAt: now });
      }
      return [...reads.values()].filter(receipt => receipt.exchangeId === exchangeId && requested.has(receipt.messageId) && receipt.userId === actorUserId).map(receipt => structuredClone(receipt));
    },

    async listExchangeMessageReads(exchangeId, actorUserId, messageId) {
      const exchange = exchanges.get(exchangeId);
      if (!exchange) throw new Error('EXCHANGE_NOT_FOUND');
      const participants = exchange.participantIds ?? exchange.participants?.map(p => p.userId) ?? [];
      if (!participants.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      const message = (messages.get(exchangeId) ?? []).find(item => String(item.id) === String(messageId));
      if (!message) throw new Error('MESSAGE_NOT_FOUND');
      if (message.senderUserId !== actorUserId) throw new Error('READ_RECEIPTS_FORBIDDEN');
      return [...reads.values()].filter(receipt => receipt.exchangeId === exchangeId && receipt.messageId === String(messageId)).map(receipt => structuredClone(receipt));
    },

    async sendExchangeMessage(exchangeId, actorUserId, rawBody) {
      const exchange = exchanges.get(exchangeId);
      if (!exchange) throw new Error('EXCHANGE_NOT_FOUND');
      const participantIds = exchange.participantIds ?? exchange.participants?.map(p => p.userId) ?? [];
      if (!participantIds.includes(actorUserId)) throw new Error('NOT_A_PARTICIPANT');
      if (repository.isUserActive && !(await repository.isUserActive(actorUserId))) throw new Error('ACCOUNT_NOT_ACTIVE');
      if (!SENDABLE_STATES.has(exchange.state)) throw new Error('MESSAGING_CLOSED');
      if (typeof rawBody !== 'string') throw new Error('INVALID_MESSAGE');
      const body = rawBody.trim();
      if (!body || body.length > 4000) throw new Error('INVALID_MESSAGE');
      for (let i = 0; i < participantIds.length; i++) {
        for (let j = i + 1; j < participantIds.length; j++) {
          if (await repository.isBlockedEitherDirection?.(participantIds[i], participantIds[j])) throw new Error('PARTICIPANTS_BLOCKED');
        }
      }
      const message = { id: nextId++, exchangeId, senderUserId: actorUserId, body, createdAt: new Date().toISOString() };
      const thread = messages.get(exchangeId) ?? [];
      thread.push(message);
      messages.set(exchangeId, thread);
      messageEvents.emit(`exchange:${exchangeId}`, { exchangeId, messageId: String(message.id), senderUserId: actorUserId });
      for (const recipientUserId of participantIds.filter(id => id !== actorUserId)) {
        repository.notificationOutboxStore.push({
          userId: recipientUserId, eventType: 'EXCHANGE_MESSAGE',
          payload: { exchangeId, messageId: String(message.id), senderUserId: actorUserId },
          status: 'PENDING', createdAt: message.createdAt
        });
      }
      return structuredClone(message);
    }
  });
}

const crypto = require("crypto");

const SESSION_TTL_MS = 10 * 60 * 1000;
const sessions = new Map();

function cleanupExpiredSessions() {
  const now = Date.now();

  for (const [sessionId, session] of sessions.entries()) {
    if (now - session.createdAt > SESSION_TTL_MS) {
      sessions.delete(sessionId);
    }
  }
}

function create(data) {
  cleanupExpiredSessions();

  const sessionId = crypto.randomUUID();
  sessions.set(sessionId, {
    ...data,
    createdAt: Date.now(),
  });

  return sessionId;
}

function get(sessionId) {
  cleanupExpiredSessions();
  return sessions.get(sessionId);
}

function remove(sessionId) {
  sessions.delete(sessionId);
}

module.exports = {
  create,
  get,
  delete: remove,
};

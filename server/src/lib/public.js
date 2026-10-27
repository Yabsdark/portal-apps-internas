export function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function toPublicSession(session, { includeToken = false } = {}) {
  return {
    id: session.id,
    userId: session.userId,
    appId: session.appId,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    lastHeartbeatAt: session.lastHeartbeatAt,
    activeSeconds: session.activeSeconds,
    idleSeconds: session.idleSeconds,
    status: session.status,
    closeReason: session.closeReason,
    ...(includeToken ? { trackerToken: session.trackerToken } : {}),
  };
}

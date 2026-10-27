import { randomBytes } from "node:crypto";
import { prisma } from "../config/db.js";
import { HttpError } from "../lib/http.js";

const GAP_CAP_SECONDS = 90;

function elapsedSeconds(session, now) {
  return Math.max(0, Math.floor((now.getTime() - session.lastHeartbeatAt.getTime()) / 1000));
}

export function assertSessionAccess(session, user, trackerToken) {
  if (trackerToken && trackerToken === session.trackerToken) return;
  if (user && user.id === session.userId) return;
  throw new HttpError(403, "No autorizado");
}

async function closeIdleEvents(db, sessionId, endedAt) {
  await db.idleEvent.updateMany({
    where: { usageSessionId: sessionId, endedAt: null },
    data: { endedAt },
  });
}

function applyGap(session, seconds) {
  if (session.status === "active") return { activeSeconds: session.activeSeconds + seconds, idleSeconds: session.idleSeconds };
  if (session.status === "idle") return { activeSeconds: session.activeSeconds, idleSeconds: session.idleSeconds + seconds };
  return { activeSeconds: session.activeSeconds, idleSeconds: session.idleSeconds };
}

async function closeSessionRecord(db, session, now, reason, { countGap }) {
  if (session.status === "closed") return session;

  const seconds = countGap ? Math.min(elapsedSeconds(session, now), GAP_CAP_SECONDS) : 0;
  const totals = applyGap(session, seconds);
  if (session.status === "idle") await closeIdleEvents(db, session.id, now);

  return db.usageSession.update({
    where: { id: session.id },
    data: {
      ...totals,
      status: "closed",
      endedAt: now,
      closeReason: reason,
      lastHeartbeatAt: countGap ? now : session.lastHeartbeatAt,
    },
  });
}

export async function closeOpenSessions(userId, reason) {
  const open = await prisma.usageSession.findMany({
    where: { userId, status: { not: "closed" } },
  });
  const now = new Date();
  for (const session of open) {
    await prisma.$transaction(async (tx) => {
      const current = await tx.usageSession.findUnique({ where: { id: session.id } });
      if (!current || current.status === "closed") return;
      await closeSessionRecord(tx, current, now, reason, { countGap: true });
    });
  }
}

export async function openSession(user, appId) {
  const app = await prisma.app.findUnique({ where: { id: appId } });
  if (!app || !app.isActive) throw new HttpError(404, "Programa no disponible");

  const permission = await prisma.permission.findUnique({
    where: { userId_appId: { userId: user.id, appId } },
  });
  if (!permission) throw new HttpError(403, "Sin acceso a este programa");

  await closeOpenSessions(user.id, "user_close");

  const session = await prisma.usageSession.create({
    data: {
      userId: user.id,
      appId,
      trackerToken: randomBytes(32).toString("hex"),
      status: "active",
    },
  });

  return { session, app };
}

export async function heartbeat(sessionId, user, trackerToken, { state, source }, timeoutMs) {
  return prisma.$transaction(async (tx) => {
    const session = await tx.usageSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new HttpError(404, "Sesión no encontrada");
    assertSessionAccess(session, user, trackerToken);
    if (session.status === "closed") return session;

    const now = new Date();
    const elapsed = elapsedSeconds(session, now);
    if (elapsed * 1000 > timeoutMs) {
      return closeSessionRecord(tx, session, now, "heartbeat_timeout", { countGap: false });
    }

    const seconds = Math.min(elapsed, GAP_CAP_SECONDS);
    const totals = applyGap(session, seconds);
    const nextStatus = source === "portal" ? session.status : state;

    if (session.status !== "idle" && nextStatus === "idle") {
      await tx.idleEvent.create({
        data: { usageSessionId: session.id, startedAt: now },
      });
    }
    if (session.status === "idle" && nextStatus === "active") {
      await closeIdleEvents(tx, session.id, now);
    }

    return tx.usageSession.update({
      where: { id: session.id },
      data: {
        ...totals,
        lastHeartbeatAt: now,
        status: nextStatus,
      },
    });
  });
}

export async function closeSession(sessionId, user, trackerToken, reason) {
  return prisma.$transaction(async (tx) => {
    const session = await tx.usageSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new HttpError(404, "Sesión no encontrada");
    assertSessionAccess(session, user, trackerToken);
    return closeSessionRecord(tx, session, new Date(), reason, { countGap: true });
  });
}

export async function sweepStaleSessions(timeoutMs) {
  const cutoff = new Date(Date.now() - timeoutMs);
  const stale = await prisma.usageSession.findMany({
    where: {
      status: { not: "closed" },
      lastHeartbeatAt: { lt: cutoff },
    },
  });

  const now = new Date();
  for (const session of stale) {
    await prisma.$transaction(async (tx) => {
      const current = await tx.usageSession.findUnique({ where: { id: session.id } });
      if (!current || current.status === "closed") return;
      if (current.status === "idle") await closeIdleEvents(tx, current.id, current.lastHeartbeatAt);
      await tx.usageSession.update({
        where: { id: current.id },
        data: {
          status: "closed",
          endedAt: now,
          closeReason: "heartbeat_timeout",
        },
      });
    });
  }

  if (stale.length > 0) {
    console.log(`Sesiones cerradas por heartbeat_timeout: ${stale.length}`);
  }
}

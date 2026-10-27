import { useEffect, useState } from "react";
import { api, closeSession } from "../api/client.js";
import { idleCloseMs, idleThresholdMs, useIdle } from "./useIdle.js";

export function useUsageSession(appId) {
  const idle = useIdle(idleThresholdMs());
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let openedId = null;

    api("/api/sessions", {
      method: "POST",
      body: JSON.stringify({ appId }),
    })
      .then((data) => {
        if (cancelled) {
          closeSession(data.session.id, "user_close");
          return;
        }
        openedId = data.session.id;
        setSession(data.session);
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message);
      });

    return () => {
      cancelled = true;
      if (openedId) closeSession(openedId, "user_close");
    };
  }, [appId]);

  useEffect(() => {
    if (!session?.id || session.status === "closed") return undefined;
    const sessionId = session.id;

    const send = (state) => {
      api(`/api/sessions/${sessionId}/heartbeat`, {
        method: "PATCH",
        body: JSON.stringify({ state, source: "app" }),
      })
        .then((data) => {
          setSession((current) => (current?.id === sessionId ? { ...current, ...data.session } : current));
        })
        .catch(() => {});
    };

    send(idle ? "idle" : "active");
    const timer = window.setInterval(() => send(idle ? "idle" : "active"), 15000);
    return () => window.clearInterval(timer);
  }, [session?.id, session?.status, idle]);

  useEffect(() => {
    if (!idle || !session?.id || session.status === "closed") return undefined;
    const sessionId = session.id;
    const timer = window.setTimeout(() => {
      closeSession(sessionId, "idle_timeout").then(() => {
        setSession((current) => (
          current?.id === sessionId
            ? { ...current, status: "closed", closeReason: "idle_timeout" }
            : current
        ));
      });
    }, idleCloseMs());
    return () => window.clearTimeout(timer);
  }, [idle, session?.id, session?.status]);

  return { session, idle, error };
}

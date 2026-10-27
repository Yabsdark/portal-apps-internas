import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { api } from "../api/client.js";
import { formatDuration, statusLabels } from "../lib/format.js";
import { Button } from "./ui.jsx";

export function SessionDock({ app, session, onSession, onClose }) {
  const [tick, setTick] = useState(0);
  const onSessionRef = useRef(onSession);
  onSessionRef.current = onSession;

  useEffect(() => {
    if (session.status !== "active") return undefined;
    const timer = window.setInterval(() => setTick((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [session.status, session.activeSeconds, session.id]);

  useEffect(() => {
    const sessionId = session.id;
    const beat = () => {
      api(`/api/sessions/${sessionId}/heartbeat`, {
        method: "PATCH",
        body: JSON.stringify({ source: "portal" }),
      })
        .then((data) => onSessionRef.current(data.session))
        .catch((error) => {
          if (error.status === 404 || error.status === 403) onSessionRef.current({ status: "closed" });
        });
    };

    beat();
    const timer = window.setInterval(beat, 15000);
    const onPageHide = () => {
      api(`/api/sessions/${sessionId}/close`, {
        method: "POST",
        body: JSON.stringify({ reason: "tab_close" }),
        keepalive: true,
      }).catch(() => {});
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [session.id]);

  const shown = session.activeSeconds + (session.status === "active" ? tick : 0);

  return (
    <motion.aside
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed inset-x-0 bottom-4 z-30 mx-auto flex w-[min(640px,calc(100%-2rem))] items-center justify-between gap-4 rounded-2xl border border-line bg-panel/95 px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur"
    >
      <div>
        <p className="text-xs uppercase tracking-wide text-mist">Sesión externa</p>
        <p className="font-semibold">{app.name}</p>
        <p className="text-sm text-mist">
          {statusLabels[session.status] || session.status} · {formatDuration(shown)} de uso
        </p>
      </div>
      <Button variant="ghost" onClick={() => onClose("user_close")}>Cerrar</Button>
    </motion.aside>
  );
}

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api, closeSession } from "../api/client.js";
import { SessionDock } from "../components/SessionDock.jsx";

const UsageContext = createContext(null);

export function UsageProvider({ children }) {
  const [external, setExternal] = useState(null);

  const openExternal = useCallback(async (app) => {
    const data = await api("/api/sessions", {
      method: "POST",
      body: JSON.stringify({ appId: app.id }),
    });
    const url = new URL(app.externalUrl);
    url.searchParams.set("portalSession", data.session.id);
    url.searchParams.set("portalToken", data.session.trackerToken);
    window.open(url.toString(), "_blank", "noopener,noreferrer");
    setExternal({ app, session: data.session });
    return data.session;
  }, []);

  const closeExternal = useCallback((reason = "user_close") => {
    setExternal((current) => {
      if (current?.session?.id) closeSession(current.session.id, reason);
      return null;
    });
  }, []);

  const syncExternal = useCallback((session) => {
    setExternal((current) => {
      if (!current) return current;
      if (session.status === "closed") return null;
      return { ...current, session };
    });
  }, []);

  const value = useMemo(
    () => ({ openExternal, closeExternal }),
    [openExternal, closeExternal],
  );

  return (
    <UsageContext.Provider value={value}>
      {children}
      {external ? (
        <SessionDock
          app={external.app}
          session={external.session}
          onSession={syncExternal}
          onClose={closeExternal}
        />
      ) : null}
    </UsageContext.Provider>
  );
}

export function useUsage() {
  const context = useContext(UsageContext);
  if (!context) throw new Error("useUsage debe usarse dentro de UsageProvider");
  return context;
}

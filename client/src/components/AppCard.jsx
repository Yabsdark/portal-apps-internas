import { motion } from "framer-motion";
import { initials } from "../lib/format.js";

export function AppCard({ app, index = 0, onOpen }) {
  return (
    <motion.button
      type="button"
      onClick={() => onOpen(app)}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06, ease: "easeOut" }}
      whileHover={{ y: -4 }}
      className="group flex h-full flex-col rounded-2xl border border-line bg-panel p-5 text-left shadow-[0_20px_50px_rgba(0,0,0,0.18)] transition hover:border-amber/60"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-amber/15 text-sm font-bold text-amber">
          {app.icon || initials(app.name)}
        </span>
        <span className="rounded-full border border-line px-2.5 py-1 text-xs text-mist">
          {app.launchType === "internal" ? "Interno" : "Externo"}
        </span>
      </div>
      <h2 className="mt-5 text-lg font-semibold">{app.name}</h2>
      <p className="mt-2 flex-1 text-sm leading-6 text-mist">
        {app.description || "Programa interno de la red."}
      </p>
      <span className="mt-5 text-sm font-semibold text-amber">
        {app.launchType === "internal" ? "Entrar" : "Abrir"}
      </span>
    </motion.button>
  );
}

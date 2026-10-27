import { useState } from "react";
import { motion } from "framer-motion";
import { Navigate, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../context/AuthContext.jsx";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to={homeFor(user)} replace />;

  async function onSubmit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const nextUser = await login(username.trim(), password);
      navigate(homeFor(nextUser), { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="hidden flex-col justify-between px-14 py-12 lg:flex">
        <p className="text-sm font-semibold tracking-[0.2em] text-amber uppercase">Red local</p>
        <div>
          <h1 className="max-w-xl text-5xl leading-tight font-semibold">Portal de aplicaciones internas</h1>
          <p className="mt-5 max-w-md text-lg text-mist">
            Un solo acceso para los programas de la oficina. Cada persona ve únicamente lo que el administrador le habilitó.
          </p>
        </div>
        <p className="text-sm text-mist">El tiempo de uso queda registrado en el servidor.</p>
      </section>
      <section className="grid place-items-center px-6 py-16">
        <motion.form
          onSubmit={onSubmit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="w-full max-w-md rounded-3xl border border-line bg-panel p-8 shadow-[0_24px_80px_rgba(0,0,0,0.28)]"
        >
          <p className="text-sm font-semibold text-amber lg:hidden">Portal interno</p>
          <h2 className="mt-2 text-2xl font-semibold">Iniciar sesión</h2>
          <p className="mt-2 text-sm text-mist">Usa el usuario que te dio el administrador.</p>
          <div className="mt-8 space-y-4">
            <Field label="Usuario">
              <input className={fieldClass} autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
            </Field>
            <Field label="Contraseña">
              <input className={fieldClass} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </Field>
            <ErrorText>{error}</ErrorText>
            <Button type="submit" className="w-full py-2.5" disabled={pending}>
              {pending ? "Entrando…" : "Entrar"}
            </Button>
          </div>
        </motion.form>
      </section>
    </main>
  );
}

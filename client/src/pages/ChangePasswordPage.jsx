import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../context/AuthContext.jsx";
import { Button, ErrorText, Field, fieldClass } from "../components/ui.jsx";

export function ChangePasswordPage() {
  const { changePassword, logout, user } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const nextUser = await changePassword(currentPassword, newPassword);
      navigate(homeFor(nextUser), { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-6">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl border border-line bg-panel p-8">
        <h1 className="text-2xl font-semibold">Cambiar contraseña</h1>
        <p className="mt-2 text-sm text-mist">
          {user?.mustChangePassword
            ? "El administrador restableció tu clave. Elige una nueva antes de continuar."
            : "Actualiza la clave de tu cuenta."}
        </p>
        <div className="mt-6 space-y-4">
          <Field label="Contraseña actual">
            <input className={fieldClass} type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
          </Field>
          <Field label="Nueva contraseña">
            <input className={fieldClass} type="password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
          </Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full" disabled={pending}>Guardar</Button>
          <Button variant="ghost" className="w-full" onClick={logout}>Salir</Button>
        </div>
      </form>
    </main>
  );
}

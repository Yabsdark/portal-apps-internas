import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const links = [
  { to: "/admin/programas", label: "Programas" },
  { to: "/admin/licencias", label: "Licencias" },
  { to: "/admin/usuarios", label: "Usuarios" },
  { to: "/admin/permisos", label: "Permisos" },
  { to: "/admin/reportes", label: "Reportes" },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-line bg-panel/80 px-5 py-6 lg:min-h-screen lg:border-r lg:border-b-0">
        <p className="text-xs font-semibold tracking-[0.18em] text-amber uppercase">Administración</p>
        <p className="mt-2 font-semibold">{user.displayName}</p>
        <nav className="mt-6 flex gap-2 overflow-auto lg:flex-col">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `rounded-lg px-3 py-2 text-sm whitespace-nowrap ${isActive ? "bg-amber text-ink" : "text-mist hover:bg-panel-2 hover:text-foam"}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 flex gap-2">
          <Button variant="ghost" onClick={() => navigate("/")}>Mis apps</Button>
          <Button variant="ghost" onClick={logout}>Salir</Button>
        </div>
      </aside>
      <section className="px-6 py-8">
        <Outlet />
      </section>
    </div>
  );
}

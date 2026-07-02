import { NavLink, Outlet } from "react-router-dom";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "Movimientos", end: true },
  { to: "/resumen", label: "Resumen", end: false },
  { to: "/categorias", label: "Categorías", end: false },
];

/**
 * Layout mobile-first: navegación inferior (accesible con una mano en
 * celular) que se convierte en barra superior en pantallas más anchas.
 */
export function AppLayout() {
  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col pb-16 sm:pb-0">
      <header className="hidden border-b border-border p-4 sm:block">
        <nav className="flex gap-4">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "text-sm font-medium text-muted-foreground",
                  isActive && "text-foreground",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 flex border-t border-border bg-background sm:hidden">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                "flex flex-1 flex-col items-center gap-1 py-3 text-xs text-muted-foreground",
                isActive && "text-foreground",
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

import type { PropsWithChildren } from "react";
import { useAuthSession } from "@/lib/authSession";
import { LoadingState } from "@/components/LoadingState";

/**
 * Bloquea el acceso a datos financieros a usuarios sin sesión (Artículo III:
 * "no existen datos financieros accesibles de forma anónima"). La pantalla
 * de login/registro es responsabilidad de otra funcionalidad; aquí solo se
 * muestra un mensaje mínimo si no hay sesión.
 */
export function AuthGuard({ children }: PropsWithChildren) {
  const { session, isLoading } = useAuthSession();

  if (isLoading) {
    return <LoadingState label="Cargando sesión…" />;
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <p className="text-muted-foreground">
          Debes iniciar sesión para ver tus datos financieros.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

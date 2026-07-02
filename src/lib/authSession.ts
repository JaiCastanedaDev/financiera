import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";

/**
 * Sesión de autenticación mínima. La UI de login/registro está fuera del
 * alcance de esta funcionalidad (se asume Supabase Auth ya provisionado,
 * ver quickstart.md); este hook solo expone la sesión actual para que RLS
 * pueda aplicarse y para redirigir a un usuario no autenticado.
 */
export function useAuthSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setIsLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
      },
    );

    return () => subscription.subscription.unsubscribe();
  }, []);

  return { session, isLoading };
}

/** Id del usuario autenticado actual; lanza si no hay sesión. */
export async function getCurrentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error("No hay una sesión activa");
  }
  return data.user.id;
}

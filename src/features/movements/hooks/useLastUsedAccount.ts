const STORAGE_KEY = "financiera:last-used-account-id";

/** Persistencia local de la última cuenta usada, como valor por defecto del selector (FR-002). */
export function useLastUsedAccount() {
  const getLastUsedAccountId = (): string | null => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  };

  const setLastUsedAccountId = (accountId: string) => {
    try {
      localStorage.setItem(STORAGE_KEY, accountId);
    } catch {
      // localStorage puede fallar en modo privado; no es crítico para el flujo.
    }
  };

  return { getLastUsedAccountId, setLastUsedAccountId };
}

import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { queryClient } from "@/lib/queryClient";
import { AuthGuard } from "@/routes/AuthGuard";
import { AppLayout } from "@/routes/AppLayout";
import { MovementsPage } from "@/routes/MovementsPage";
import { SummaryPage } from "@/routes/SummaryPage";
import { CategoriesPage } from "@/routes/CategoriesPage";
import { ToastProvider } from "@/components/ui/toast";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthGuard>
          <BrowserRouter>
            <Routes>
              <Route element={<AppLayout />}>
                <Route index element={<MovementsPage />} />
                <Route path="resumen" element={<SummaryPage />} />
                <Route path="categorias" element={<CategoriesPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthGuard>
      </ToastProvider>
    </QueryClientProvider>
  );
}

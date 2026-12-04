import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { BrowserRouter } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppDataProvider } from "@/context/AppData";
import { AuthProvider } from "@/context/AuthContext";
import { Rotas } from "@/Rotas";
import { LetraProvider } from "@/util/letra";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <AppDataProvider>
            <MotionConfig reducedMotion="user">
              <BrowserRouter>
                <LetraProvider>
                  <Rotas />
                </LetraProvider>
              </BrowserRouter>
            </MotionConfig>
          </AppDataProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

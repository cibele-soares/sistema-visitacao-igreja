import { MotionConfig } from "motion/react";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { Rotas } from "@/Rotas";
import { LetraProvider } from "@/util/letra";

export default function App() {
  return (
    <AuthProvider>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <LetraProvider>
            <Rotas />
          </LetraProvider>
        </BrowserRouter>
      </MotionConfig>
    </AuthProvider>
  );
}

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Providers } from "./context/Providers";
import { ErrorBoundary } from "./components/ErrorBoundary";
import App from "./App";
import PanelPage from "./pages/PanelPage";
import { vigilarSesion } from "./lib/sesion";
import "./globals.css";

vigilarSesion();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/panel" element={<PanelPage />} />
          <Route path="*" element={<Providers><App /></Providers>} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);


import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Providers } from "./context/Providers";
import { ErrorBoundary } from "./components/ErrorBoundary";
import App from "./App";
import "./globals.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Providers>
          <Routes>
            <Route path="*" element={<App />} />
          </Routes>
        </Providers>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);


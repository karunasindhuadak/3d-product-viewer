import React from "react";
import { Toaster } from "react-hot-toast";
import HomePage from "./pages/HomePage.jsx";

function App() {
  return (
    <>
      <Toaster
        position="top-left"
        gutter={10}
        containerStyle={{
          top: 72,
          left: 16,
          right: 16,
          bottom: 16,
        }}
        toastOptions={{
          duration: 3000,
          style: {
            background: "rgba(15, 23, 42, 0.94)",
            color: "#f8fafc",
            border: "1px solid rgba(148, 163, 184, 0.2)",
            borderRadius: "12px",
            padding: "10px 14px",
            fontSize: "0.8125rem",
            lineHeight: "1.4",
            maxWidth: "min(22rem, calc(100vw - 2rem))",
            boxShadow: "0 12px 32px rgba(2, 6, 23, 0.45)",
            backdropFilter: "blur(10px)",
          },
          success: {
            duration: 3000,
            style: {
              border: "1px solid rgba(52, 211, 153, 0.35)",
            },
            iconTheme: {
              primary: "#34d399",
              secondary: "#0f172a",
            },
          },
          error: {
            duration: 4500,
            style: {
              border: "1px solid rgba(248, 113, 113, 0.35)",
            },
            iconTheme: {
              primary: "#f87171",
              secondary: "#0f172a",
            },
          },
          loading: {
            duration: Infinity,
            style: {
              border: "1px solid rgba(129, 140, 248, 0.35)",
            },
            iconTheme: {
              primary: "#818cf8",
              secondary: "#1e293b",
            },
          },
        }}
      />
      <HomePage />
    </>
  );
}

export default App;

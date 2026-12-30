import React from "react";
import { Toaster } from "react-hot-toast";
import HomePage from "./pages/HomePage.jsx";

function App() {
  return (
    <>
      <Toaster
        position="bottom-left"
        toastOptions={{
          style: {
            background: "#1e293b",
            color: "#f1f5f9",
            border: "1px solid #334155",
            fontSize: "0.875rem",
          },
        }}
      />
      <HomePage />
    </>
  );
}

export default App;

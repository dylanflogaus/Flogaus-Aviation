import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";

export function renderApp(url: string) {
  return renderToString(
    React.createElement(
      StaticRouter,
      { location: url },
      React.createElement(
        AuthProvider,
        null,
        React.createElement(App),
      ),
    ),
  );
}

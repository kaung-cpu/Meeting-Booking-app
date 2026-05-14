import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ApolloProvider } from "@apollo/client/react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./index.css";

import { apolloClient } from "./services/apolloClient";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { AdminPage } from "./pages/AdminPage";
import { AdminGuard, AppShell } from "./AppShell";

import { SettingsProvider } from "./context/SettingsContext";

import BookingPage from "./pages/BookingPage";
import WelcomePage from "./pages/WelcomePage";
import AccountSettingsPage from "./pages/AccountSettingsPage";
import CalendarPage from "./pages/CalendarPage";

import PublicShell from "./PublicShell";

const router = createBrowserRouter([
  {
    element: <PublicShell />,
    children: [
      { path: "/", element: <WelcomePage /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      {
        element: <AppShell />,
        children: [
          { path: "/booking", element: <BookingPage /> },
          { path: "/calendar", element: <CalendarPage /> },
          { path: "/account", element: <AccountSettingsPage /> },
        ],
      },
      {
        element: <AdminGuard />,
        children: [{ path: "/admin", element: <AdminPage /> }],
      },
    ],
  },
]);



createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ApolloProvider client={apolloClient}>
      <SettingsProvider>
        <RouterProvider router={router} />
      </SettingsProvider>
    </ApolloProvider>
  </StrictMode>,
)

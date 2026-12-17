import HelpPage from "./pages/HelpPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import "./accessibility.css";
import StatisticsPage from "./pages/StatisticsPage.jsx";
import React from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, Navigate, RouterProvider } from "react-router-dom";

import App from "./App.jsx";
import Home from "./pages/Home.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import Match from "./pages/Match.jsx";
import LiveCenterPage from "./pages/LiveCenterPage.jsx";
import Players from "./pages/Players.jsx";
import PlayerProfilePage from "./pages/PlayerProfilePage.jsx";
import Ranking from "./pages/Ranking.jsx";
import Compare from "./pages/Compare.jsx";
import LeGazalPage from "./pages/LeGazalPage.jsx";
import LeGazalAdminDemoPage from "./features/le-gazal/LeGazalAdminDemoPage.jsx";
import PorraPage from "./pages/PorraPage.jsx";

import AuthPage from "./pages/AuthPage.jsx";
import FantasyHome from "./pages/FantasyHome.jsx";
import NotificationSettingsPage from "./pages/NotificationSettingsPage.jsx";
import AdminCenter from "./pages/AdminCenter.jsx";
import AdminFantasyPage from "./pages/AdminFantasyPage.jsx";
import AdminPorraPage from "./pages/AdminPorraPage.jsx";
import AdminPlayers from "./pages/AdminPlayers.jsx";
import ExportCenterPage from "./pages/ExportCenterPage.jsx";
import LiveStatsSetup from "./pages/LiveStatsSetup.jsx";
import LiveStatsWithStaffPage from "./pages/LiveStatsWithStaffPage.jsx";
import LiveStatsReviewPage from "./pages/LiveStatsReviewPage.jsx";
import LiveReliabilityGuard from "./features/live-stats/LiveReliabilityGuard.jsx";
import FantasyBuilder from "./pages/FantasyBuilder.jsx";
import FantasyMarketPreview from "./pages/FantasyMarketPreview.jsx";
import FantasyHistory from "./pages/FantasyHistory.jsx";
import FantasyRanking from "./pages/FantasyRanking.jsx";
import FantasyTeamHistory from "./pages/FantasyTeamHistory.jsx";

import { AuthProvider } from "./context/AuthContext.jsx";
import { SeasonProvider } from "./context/SeasonContext.jsx";
import PrivateRoute from "./components/PrivateRoute.jsx";
import { supabase } from "./lib/supabaseClient.js";
import { prepareAuthCallback } from "./lib/authCallback.js";
import { installFantasyStatsFetchAdapter } from "./lib/fantasyGameweekStats.js";

import "./index.css";
import "./mobile.css";
import "./fantasy-mobile.css";
import "./fantasy-history-polish.css";
import "./responsive-cleanup.css";
import "./ux-final-polish.css";
import "./google-oauth.css";
import "./porra-nav.css";
import ForgotPassword from "./components/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";

installFantasyStatsFetchAdapter();

async function startApp() {
  await prepareAuthCallback(supabase.auth);

  const router = createHashRouter([
    {
      path: "/",
      element: <App />,
      children: [
        { index: true, element: <Home /> },
        { path: "partidos", element: <CalendarPage /> },
        { path: "ayuda", element: <HelpPage /> },
        { path: "*", element: <NotFoundPage /> },
        { path: "partido/:id", element: <Match /> },
        { path: "live/:matchId", element: <LiveCenterPage /> },
        { path: "jugadores", element: <Players /> },
        { path: "jugador/:name", element: <PlayerProfilePage /> },
        { path: "ranking", element: <Ranking /> },
        { path: "compare", element: <Compare /> },
        { path: "estadisticas", element: <StatisticsPage /> },
        { path: "le-gazal", element: <Navigate to="/fantasy/le-gazal" replace /> },

        { path: "login", element: <AuthPage /> },
        { path: "forgot-password", element: <ForgotPassword /> },
        { path: "reset-password", element: <ResetPassword /> },
        {
          path: "porra",
          element: (
            <PrivateRoute>
              <PorraPage />
            </PrivateRoute>
          ),
        },
        {
          path: "notificaciones",
          element: (
            <PrivateRoute>
              <NotificationSettingsPage />
            </PrivateRoute>
          ),
        },

        {
          path: "fantasy",
          element: (
            <PrivateRoute>
              <FantasyHome />
            </PrivateRoute>
          ),
        },
        {
          path: "fantasy/crear-equipo",
          element: (
            <PrivateRoute>
              <FantasyBuilder />
            </PrivateRoute>
          ),
        },
        {
          path: "fantasy/mercado",
          element: <PrivateRoute><FantasyMarketPreview /></PrivateRoute>,
        },
        {
          path: "fantasy/historial",
          element: (
            <PrivateRoute>
              <FantasyHistory />
            </PrivateRoute>
          ),
        },
        {
          path: "fantasy/ranking",
          element: (
            <PrivateRoute>
              <FantasyRanking />
            </PrivateRoute>
          ),
        },
        {
          path: "fantasy/team/:teamId",
          element: (
            <PrivateRoute>
              <FantasyTeamHistory />
            </PrivateRoute>
          ),
        },
        {
          path: "fantasy/le-gazal",
          element: (
            <PrivateRoute>
              <LeGazalPage />
            </PrivateRoute>
          ),
        },
        {
          path: "fantasy/le-gazal-diversion",
          element: (
            <PrivateRoute>
              <LeGazalAdminDemoPage publicMode />
            </PrivateRoute>
          ),
        },
        {
          path: "fantasy/le-gazal-demo",
          element: (
            <PrivateRoute adminOnly={true}>
              <LeGazalAdminDemoPage />
            </PrivateRoute>
          ),
        },
        {
          path: "admin",
          element: (
            <PrivateRoute adminOnly={true}>
              <AdminCenter />
            </PrivateRoute>
          ),
        },
        {
          path: "admin/fantasy",
          element: (
            <PrivateRoute adminOnly={true}>
              <AdminFantasyPage />
            </PrivateRoute>
          ),
        },
        {
          path: "admin/porra",
          element: (
            <PrivateRoute adminOnly={true}>
              <AdminPorraPage />
            </PrivateRoute>
          ),
        },
        {
          path: "admin/players",
          element: (
            <PrivateRoute adminOnly={true}>
              <AdminPlayers />
            </PrivateRoute>
          ),
        },
        {
          path: "admin/exportaciones",
          element: (
            <PrivateRoute adminOnly={true}>
              <ExportCenterPage />
            </PrivateRoute>
          ),
        },
        {
          path: "admin/live/setup",
          element: (
            <PrivateRoute adminOnly={true}>
              <LiveStatsSetup />
            </PrivateRoute>
          ),
        },
        {
          path: "admin/live",
          element: (
            <PrivateRoute adminOnly={true}>
              <LiveStatsWithStaffPage />
            </PrivateRoute>
          ),
        },
        {
          path: "admin/live/review",
          element: (
            <PrivateRoute adminOnly={true}>
              <LiveReliabilityGuard>
                <LiveStatsReviewPage />
              </LiveReliabilityGuard>
            </PrivateRoute>
          ),
        },
      ],
    },
  ]);

  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <AuthProvider>
        <SeasonProvider>
          <RouterProvider router={router} />
        </SeasonProvider>
      </AuthProvider>
    </React.StrictMode>
  );

}

function allowGalleryForAdminPlayerPhotos(event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  if (input.type !== "file" || !input.hasAttribute("capture")) return;
  if (!input.closest(".admin-players")) return;
  input.removeAttribute("capture");
}

document.addEventListener("pointerdown", allowGalleryForAdminPlayerPhotos, true);
document.addEventListener("click", allowGalleryForAdminPlayerPhotos, true);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch((error) => console.error("Service worker registration failed:", error));
  });
}


startApp().catch(() => {
  createRoot(document.getElementById("root")).render(
    <p role="alert">No se ha podido iniciar la aplicación. Recarga la página para intentarlo de nuevo.</p>
  );
});

import React from "react";
import AnalyticsPage from "./pages/AnalyticsPage.jsx";

const analyticsRoutes = [
  {
    path: "/platform/analytics",
    element: <AnalyticsPage />,
    platform: true,
  },
];

export default analyticsRoutes;

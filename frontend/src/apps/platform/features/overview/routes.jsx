import React from "react";
import OverviewPage from "./pages/OverviewPage.jsx";

const overviewRoutes = [
  {
    path: "/platform/overview",
    element: <OverviewPage />,
    platform: true,
  },
];

export default overviewRoutes;

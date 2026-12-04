import BoutiqueMessagingPage from "./pages/BoutiqueMessagingPage.jsx";

const boutiqueMessagingRoutes = [
  {
    path: "/messaging",
    element: <BoutiqueMessagingPage />,
    permission: "messaging",
  },
];

export default boutiqueMessagingRoutes;

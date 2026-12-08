import MessagingPage from "./pages/MessagingPage.jsx";

const messagingRoutes = [
  {
    path: "/messaging",
    element: <MessagingPage />,
    permission: "messaging",
  },
  {
    path: "/platform/messaging",
    element: <MessagingPage />,
    platform: true,
  },
];

export default messagingRoutes;

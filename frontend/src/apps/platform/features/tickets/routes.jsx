import TicketsPage from "./pages/TicketsPage.jsx";

const ticketRoutes = [
  {
    path: "/platform/tickets",
    element: <TicketsPage />,
    platform: true,
  },
];

export default ticketRoutes;

import InvoicesPage from "./pages/InvoicesPage.jsx";

const invoiceRoutes = [
  {
    path: "/platform/invoices",
    element: <InvoicesPage />,
    platform: true,
  },
];

export default invoiceRoutes;

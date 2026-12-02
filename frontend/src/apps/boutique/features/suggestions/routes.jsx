import SuggestionsPage from "./pages/SuggestionsPage.jsx";

const suggestionRoutes = [
  {
    path: "/suggestions",
    element: <SuggestionsPage />,
    permission: "suggestions",
  },
];

export default suggestionRoutes;

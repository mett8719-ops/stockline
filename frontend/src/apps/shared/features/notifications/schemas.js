const notificationCategories = {
  compte: "Compte",
  facturation: "Facturation",
  securite: "Sécurité",
  systeme: "Système",
  metier: "Métier",
};

export function getSafeNotificationPath(link) {
  if (typeof link !== "string" || !link.startsWith("/") || link.startsWith("//")) {
    return null;
  }

  try {
    const url = new URL(link, "https://stockline.invalid");
    if (url.origin !== "https://stockline.invalid") return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export { notificationCategories };

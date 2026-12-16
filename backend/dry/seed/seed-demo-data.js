/**
 * Donnees de demonstration completes et idempotentes pour tous les espaces
 * (Console Admin Plateforme, Espace Boutique T001, Site Public, Support/Messagerie).
 */
const argon2 = require("@node-rs/argon2");
const {
  SHOP_STATUS,
  SIGNUP_STATUS,
  BILLING_CYCLE,
  SHOP_ROLES,
  DEFAULT_ROLE_PERMISSIONS,
  DOCUMENT_TYPES,
  DOCUMENT_STATUS,
  TICKET_STATUS,
  TICKET_PRIORITY,
  SUGGESTION_STATUS,
  NOTIFICATION_CATEGORIES,
} = require("../core/constants");

const ShopModel = require("../dry-app/platform/features/shop/model/shop.model");
const SignupRequestModel = require("../dry-app/platform/features/signup-review/model/signup-request.model");
const PlatformInvoiceModel = require("../dry-app/platform/features/billing/model/platform-invoice.model");
const UsageEventModel = require("../dry-app/platform/features/analytic/model/usage-event.model");
const AuditLogModel = require("../dry-app/platform/features/audit-log/model/audit-log.model");
const TestimonialModel = require("../dry-app/public/features/testimonial/model/testimonial.model");

const UserModel = require("../dry-app/boutique/features/auth/model/user.model");
const UnitModel = require("../dry-app/boutique/features/unit/model/unit.model");
const ProductModel = require("../dry-app/boutique/features/product/model/product.model");
const CustomerModel = require("../dry-app/boutique/features/customer/model/customer.model");
const SupplierModel = require("../dry-app/boutique/features/supplier/model/supplier.model");
const SaleModel = require("../dry-app/boutique/features/sale/model/sale.model");
const CashTransactionModel = require("../dry-app/boutique/features/treasury/model/cash-transaction.model");
const DocumentModel = require("../dry-app/boutique/features/document/model/document.model");
const SuggestionModel = require("../dry-app/boutique/features/suggestion/model/suggestion.model");

const TicketModel = require("../dry-app/shared/features/ticket/model/ticket.model");
const ConversationModel = require("../dry-app/shared/features/messaging/model/conversation.model");
const MessageModel = require("../dry-app/shared/features/messaging/model/message.model");
const NotificationModel = require("../dry-app/shared/features/notification/model/notification.model");

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function formatDay(date) {
  return date.toISOString().slice(0, 10);
}

async function seedDemoData({ plansCrees, shopDemo }) {
  const shopId = shopDemo._id;

  const [superAdmin, gerant, caissier] = await Promise.all([
    UserModel.findOne({ role: "super_admin" }),
    UserModel.findOne({ email: "gerant@stockline.cg" }),
    UserModel.findOne({ email: "caissier@stockline.cg" }),
  ]);

  // ── 1. Boutiques supplémentaires pour la Console Admin ──────────────────
  const extraShops = [
    {
      code: "T002",
      nom: "Dépôt Limete SARL",
      typeActivite: "depot_grossiste",
      adresse: "Boulevard Lumumba 45",
      ville: "Pointe-Noire",
      pays: "Congo",
      telephone: "+242065112233",
      email: "contact@depot-limete.cg",
      statut: SHOP_STATUS.ACTIVE,
      planId: plansCrees.Enterprise?._id || plansCrees.Pro?._id,
      cycleFacturation: BILLING_CYCLE.MONTHLY,
      dateProchainRenouvellement: daysFromNow(18),
      devise: "XAF",
    },
    {
      code: "T003",
      nom: "Pharmacie Vie & Santé",
      typeActivite: "pharmacie",
      adresse: "Avenue Charles de Gaulle 12",
      ville: "Brazzaville",
      pays: "Congo",
      telephone: "+242065334455",
      email: "s.nkashama@viesante.cg",
      statut: SHOP_STATUS.ACTIVE,
      planId: plansCrees.Starter?._id,
      cycleFacturation: BILLING_CYCLE.MONTHLY,
      dateProchainRenouvellement: daysAgo(12),
      devise: "XAF",
    },
    {
      code: "T004",
      nom: "Quincaillerie Centrale",
      typeActivite: "quincaillerie",
      adresse: "Marché Central",
      ville: "Dolisie",
      pays: "Congo",
      telephone: "+242065778899",
      email: "quincaillerie@centrale.cg",
      statut: SHOP_STATUS.FROZEN,
      motifGel: "Vérification de facturation en cours",
      planId: plansCrees.Pro?._id,
      cycleFacturation: BILLING_CYCLE.MONTHLY,
      dateProchainRenouvellement: daysAgo(3),
      devise: "XAF",
    },
  ];

  const shopsByCode = { T001: shopDemo };
  for (const data of extraShops) {
    let s = await ShopModel.findOne({ code: data.code });
    if (!s) {
      s = await ShopModel.create(data);
      console.log(`  Boutique creee : ${s.nom} (${s.code})`.green);
    }
    shopsByCode[data.code] = s;
  }

  // ── 2. Comptes Magasinier & Comptable pour T001 ─────────────────────────
  const extraUsers = [
    {
      nom: "Magasinier Démo",
      email: "magasinier@stockline.cg",
      telephone: "+242066000003",
      passwordHash: "Magasinier2026!",
      role: SHOP_ROLES.MAGASINIER,
      permissions: DEFAULT_ROLE_PERMISSIONS[SHOP_ROLES.MAGASINIER],
    },
    {
      nom: "Comptable Démo",
      email: "comptable@stockline.cg",
      telephone: "+242066000004",
      passwordHash: "Comptable2026!",
      role: SHOP_ROLES.COMPTABLE,
      permissions: DEFAULT_ROLE_PERMISSIONS[SHOP_ROLES.COMPTABLE],
    },
  ];
  for (const u of extraUsers) {
    const exists = await UserModel.findOne({ email: u.email });
    if (!exists) {
      await UserModel.create({
        ...u,
        shopId,
        doitChangerMotDePasse: false,
        actif: true,
      });
      console.log(`  Compte ${u.role} cree : ${u.email}`.green);
    }
  }

  // ── 3. Demandes d'inscription en attente (Console Admin) ────────────────
  const demoPasswordHash = await argon2.hash("DemoPass2026!");
  const signupRequests = [
    {
      boutique: {
        nom: "Superette Mama Grace",
        typeActivite: "supermarche",
        pays: "CG",
        adresse: "Avenue de l'Indépendance 88",
        ville: "Brazzaville",
      },
      proprietaire: {
        nomComplet: "Grace Mbuyi",
        email: "grace.mbuyi@mamagrace.cg",
        telephone: "+242066123456",
        passwordHash: demoPasswordHash,
      },
      abonnement: {
        planId: plansCrees.Pro?._id,
        planNom: "Pro",
        prixMensuel: 45000,
        cycle: BILLING_CYCLE.MONTHLY,
      },
      cguAcceptees: true,
      statut: SIGNUP_STATUS.PENDING,
    },
    {
      boutique: {
        nom: "Dépôt Lelo & Frères",
        typeActivite: "depot_grossiste",
        pays: "CG",
        adresse: "Zone Portuaire",
        ville: "Pointe-Noire",
      },
      proprietaire: {
        nomComplet: "Jean-Baptiste Lelo",
        email: "jb.lelo@depotlelo.cg",
        telephone: "+242066654321",
        passwordHash: demoPasswordHash,
      },
      abonnement: {
        planId: plansCrees.Enterprise?._id || plansCrees.Pro?._id,
        planNom: "Enterprise",
        prixMensuel: 120000,
        cycle: BILLING_CYCLE.MONTHLY,
      },
      cguAcceptees: true,
      statut: SIGNUP_STATUS.IN_REVIEW,
    },
    {
      boutique: {
        nom: "Boutique Horizon",
        typeActivite: "boutique_detail",
        pays: "CG",
        adresse: "Quartier Poto-Poto",
        ville: "Brazzaville",
      },
      proprietaire: {
        nomComplet: "Marc Mouamba",
        email: "marc@horizon.cg",
        telephone: "+242066987654",
        passwordHash: demoPasswordHash,
      },
      abonnement: {
        planId: plansCrees.Starter?._id,
        planNom: "Starter",
        prixMensuel: 15000,
        cycle: BILLING_CYCLE.MONTHLY,
      },
      cguAcceptees: true,
      statut: SIGNUP_STATUS.INFO_REQUESTED,
    },
  ];
  for (const reqData of signupRequests) {
    const exists = await SignupRequestModel.findOne({
      "proprietaire.email": reqData.proprietaire.email,
    });
    if (!exists) {
      await SignupRequestModel.create(reqData);
      console.log(`  Demande inscription creee : ${reqData.boutique.nom}`.green);
    }
  }

  // ── 4. Factures plateforme (MRR, évolution & retards) ───────────────────
  const invoices = [
    {
      numero: "PF-2026-0001",
      shopId: shopsByCode.T001._id,
      shopNom: shopsByCode.T001.nom,
      planId: plansCrees.Pro?._id,
      planNom: "Pro",
      periodeLibelle: "Mois précédent",
      montant: 45000,
      statut: "paye",
      dateEmission: daysAgo(35),
      dateEcheance: daysAgo(30),
      datePaiement: daysAgo(34),
    },
    {
      numero: "PF-2026-0002",
      shopId: shopsByCode.T002._id,
      shopNom: shopsByCode.T002.nom,
      planId: plansCrees.Enterprise?._id,
      planNom: "Enterprise",
      periodeLibelle: "Mois précédent",
      montant: 120000,
      statut: "paye",
      dateEmission: daysAgo(32),
      dateEcheance: daysAgo(27),
      datePaiement: daysAgo(31),
    },
    {
      numero: "PF-2026-0003",
      shopId: shopsByCode.T001._id,
      shopNom: shopsByCode.T001.nom,
      planId: plansCrees.Pro?._id,
      planNom: "Pro",
      periodeLibelle: "Mois en cours",
      montant: 45000,
      statut: "paye",
      dateEmission: daysAgo(5),
      dateEcheance: daysFromNow(10),
      datePaiement: daysAgo(4),
    },
    {
      numero: "PF-2026-0004",
      shopId: shopsByCode.T002._id,
      shopNom: shopsByCode.T002.nom,
      planId: plansCrees.Enterprise?._id,
      planNom: "Enterprise",
      periodeLibelle: "Mois en cours",
      montant: 120000,
      statut: "paye",
      dateEmission: daysAgo(4),
      dateEcheance: daysFromNow(12),
      datePaiement: daysAgo(3),
    },
    {
      numero: "PF-2026-0005",
      shopId: shopsByCode.T003._id,
      shopNom: shopsByCode.T003.nom,
      planId: plansCrees.Starter?._id,
      planNom: "Starter",
      periodeLibelle: "Mois en cours",
      montant: 15000,
      statut: "en_retard",
      dateEmission: daysAgo(18),
      dateEcheance: daysAgo(12),
      joursRetard: 12,
    },
    {
      numero: "PF-2026-0006",
      shopId: shopsByCode.T004._id,
      shopNom: shopsByCode.T004.nom,
      planId: plansCrees.Pro?._id,
      planNom: "Pro",
      periodeLibelle: "Mois en cours",
      montant: 45000,
      statut: "en_attente",
      dateEmission: daysAgo(2),
      dateEcheance: daysFromNow(13),
    },
  ];
  for (const inv of invoices) {
    const exists = await PlatformInvoiceModel.findOne({ numero: inv.numero });
    if (!exists) {
      await PlatformInvoiceModel.create(inv);
    }
  }

  // ── 5. Analytique d'usage (7 derniers jours) ────────────────────────────
  const modules = ["pos", "products", "stock", "customers", "documents", "treasury"];
  for (let d = 6; d >= 0; d -= 1) {
    const jour = formatDay(daysAgo(d));
    for (let idx = 0; idx < modules.length; idx += 1) {
      const mod = modules[idx];
      const exists = await UsageEventModel.findOne({ jour, module: mod });
      if (!exists) {
        await UsageEventModel.create({
          jour,
          module: mod,
          sessions: 40 + (6 - d) * 12 + (modules.length - idx) * 15,
          boutiquesActives: 3,
          adoptionParPlan: { starter: 55, pro: 90, enterprise: 100 },
        });
      }
    }
  }

  // ── 6. Journaux d'audit & Sécurité ──────────────────────────────────────
  const auditCount = await AuditLogModel.countDocuments();
  if (auditCount === 0) {
    await AuditLogModel.insertMany([
      {
        action: "shop.approve",
        shopId,
        auteurId: superAdmin?._id,
        auteurNom: superAdmin?.nom || "Super Administrateur",
        auteurRole: "super_admin",
        cible: "Shop",
        cibleId: String(shopId),
        severite: "info",
        ip: "127.0.0.1",
      },
      {
        action: "shop.freeze",
        shopId: shopsByCode.T004._id,
        auteurId: superAdmin?._id,
        auteurNom: superAdmin?.nom || "Super Administrateur",
        auteurRole: "super_admin",
        cible: "Shop",
        cibleId: String(shopsByCode.T004._id),
        severite: "moyenne",
        ip: "127.0.0.1",
      },
      {
        action: "auth.login_failed",
        auteurNom: "Inconnu",
        severite: "haute",
        ip: "196.223.45.12",
      },
      {
        action: "product.price_changed",
        shopId,
        auteurId: gerant?._id,
        auteurNom: gerant?.nom || "Gérant Démo",
        auteurRole: "admin",
        cible: "Product",
        severite: "info",
        ip: "127.0.0.1",
      },
    ]);
    console.log("  Journaux d'audit initialises".green);
  }

  // ── 7. Témoignages publics (LandingPage) ────────────────────────────────
  const testimonialsCount = await TestimonialModel.countDocuments();
  if (testimonialsCount === 0) {
    await TestimonialModel.insertMany([
      {
        nom: "Grace Mbuyi",
        boutique: "Superette Mama Grace",
        ville: "Brazzaville",
        citation:
          "Depuis Stockline, nos caissières encaissent deux fois plus vite et je suis mon stock en temps réel depuis mon téléphone.",
        note: 5,
        publie: true,
        ordre: 1,
      },
      {
        nom: "Jean-Baptiste Lelo",
        boutique: "Dépôt Limete SARL",
        ville: "Pointe-Noire",
        citation:
          "Les dettes fournisseurs et les créances clients sont enfin maîtrisées. Plus aucune facture ne se perd.",
        note: 5,
        publie: true,
        ordre: 2,
      },
      {
        nom: "Dr. Samuel Nkashama",
        boutique: "Pharmacie Vie & Santé",
        ville: "Brazzaville",
        citation:
          "Les alertes de rupture et le mode hors-ligne nous sauvent la mise à chaque coupure réseau.",
        note: 5,
        publie: true,
        ordre: 3,
      },
    ]);
    console.log("  Temoignages publics crees".green);
  }

  // ── 8. Unités de mesure, Clients & Fournisseurs (Boutique T001) ─────────
  const unitNames = ["pièce", "sac", "bidon", "paquet", "pack", "boîte", "kg", "litre"];
  for (let i = 0; i < unitNames.length; i += 1) {
    const nom = unitNames[i];
    const exists = await UnitModel.findOne({ shopId, nom });
    if (!exists) {
      await UnitModel.create({ shopId, nom, ordre: i + 1, actif: true });
    }
  }

  const customersData = [
    {
      nom: "Client Comptoir",
      telephone: "+242060000000",
      categorie: "particulier",
      soldeCredit: 0,
      totalAchats: 125000,
      nombreAchats: 8,
    },
    {
      nom: "Maman Pauline Ngoma",
      telephone: "+242066111222",
      adresse: "Bacongo, Rue Mfoa",
      categorie: "revendeur",
      soldeCredit: 35000,
      plafondCredit: 100000,
      totalAchats: 245000,
      nombreAchats: 12,
      dernierAchat: daysAgo(2),
    },
    {
      nom: "Restaurant Le Palmier",
      telephone: "+242066333444",
      email: "commandes@lepalmier.cg",
      adresse: "Centre-Ville, Brazzaville",
      categorie: "entreprise",
      soldeCredit: 75000,
      plafondCredit: 300000,
      totalAchats: 680000,
      nombreAchats: 15,
      dernierAchat: daysAgo(1),
    },
  ];
  const createdCustomers = [];
  for (const c of customersData) {
    let doc = await CustomerModel.findOne({ shopId, nom: c.nom });
    if (!doc) {
      doc = await CustomerModel.create({ ...c, shopId });
    }
    createdCustomers.push(doc);
  }

  const suppliersData = [
    {
      nom: "Congolaise de Distribution (CODIS)",
      contactNom: "M. Bikoumou",
      telephone: "+242065889900",
      email: "ventes@codis.cg",
      adresse: "Zone Industrielle Mpila",
      produitsHabituels: ["Riz Parfumé 25kg", "Huile Végétale 5L"],
      soldeDu: 180000,
      totalAchats: 920000,
      derniereCommande: daysAgo(4),
    },
    {
      nom: "Brasseries & Boissons du Congo",
      contactNom: "Mme Makaya",
      telephone: "+242065445566",
      email: "pro@bracongo.cg",
      adresse: "Pointe-Noire",
      produitsHabituels: ["Eau Minérale Mayo 1.5L (Pack x6)"],
      soldeDu: 0,
      totalAchats: 450000,
      derniereCommande: daysAgo(7),
    },
  ];
  for (const sup of suppliersData) {
    const exists = await SupplierModel.findOne({ shopId, nom: sup.nom });
    if (!exists) {
      await SupplierModel.create({ ...sup, shopId });
    }
  }

  // ── 9. Ventes POS & Transactions Trésorerie (Boutique T001) ─────────────
  const salesCount = await SaleModel.countDocuments({ shopId });
  const products = await ProductModel.find({ shopId }).lean();
  if (salesCount === 0 && products.length >= 3) {
    const p1 = products[0];
    const p2 = products[1];
    const p3 = products[2];
    const seedSales = [
      {
        reference: "#0001",
        lignes: [
          {
            produitId: p1._id,
            produitNom: p1.nom,
            unite: p1.unite,
            quantite: 2,
            prixUnitaire: p1.prixVente,
            prixAchatUnitaire: p1.prixAchat,
            totalLigne: p1.prixVente * 2,
            beneficeLigne: (p1.prixVente - p1.prixAchat) * 2,
          },
        ],
        sousTotal: p1.prixVente * 2,
        montantTotal: p1.prixVente * 2,
        montantPaye: p1.prixVente * 2,
        montantRemis: p1.prixVente * 2,
        beneficeTotal: (p1.prixVente - p1.prixAchat) * 2,
        statut: "payee",
        paiements: [{ mode: "especes", montant: p1.prixVente * 2 }],
        clientId: createdCustomers[0]._id,
        clientNom: createdCustomers[0].nom,
        caissierId: caissier?._id || gerant?._id,
        caissierNom: caissier?.nom || "Caissier Démo",
        clientOperationId: "seed-sale-0001",
        createdAt: daysAgo(2),
      },
      {
        reference: "#0002",
        lignes: [
          {
            produitId: p2._id,
            produitNom: p2.nom,
            unite: p2.unite,
            quantite: 3,
            prixUnitaire: p2.prixVente,
            prixAchatUnitaire: p2.prixAchat,
            totalLigne: p2.prixVente * 3,
            beneficeLigne: (p2.prixVente - p2.prixAchat) * 3,
          },
          {
            produitId: p3._id,
            produitNom: p3.nom,
            unite: p3.unite,
            quantite: 5,
            prixUnitaire: p3.prixVente,
            prixAchatUnitaire: p3.prixAchat,
            totalLigne: p3.prixVente * 5,
            beneficeLigne: (p3.prixVente - p3.prixAchat) * 5,
          },
        ],
        sousTotal: p2.prixVente * 3 + p3.prixVente * 5,
        montantTotal: p2.prixVente * 3 + p3.prixVente * 5,
        montantPaye: p2.prixVente * 3 + p3.prixVente * 5,
        montantRemis: p2.prixVente * 3 + p3.prixVente * 5,
        beneficeTotal: (p2.prixVente - p2.prixAchat) * 3 + (p3.prixVente - p3.prixAchat) * 5,
        statut: "payee",
        paiements: [{ mode: "mobile_money", montant: p2.prixVente * 3 + p3.prixVente * 5 }],
        clientId: createdCustomers[1]._id,
        clientNom: createdCustomers[1].nom,
        caissierId: caissier?._id || gerant?._id,
        caissierNom: caissier?.nom || "Caissier Démo",
        clientOperationId: "seed-sale-0002",
        createdAt: daysAgo(1),
      },
      {
        reference: "#0003",
        lignes: [
          {
            produitId: p1._id,
            produitNom: p1.nom,
            unite: p1.unite,
            quantite: 1,
            prixUnitaire: p1.prixVente,
            prixAchatUnitaire: p1.prixAchat,
            totalLigne: p1.prixVente,
            beneficeLigne: p1.prixVente - p1.prixAchat,
          },
        ],
        sousTotal: p1.prixVente,
        montantTotal: p1.prixVente,
        montantPaye: p1.prixVente,
        montantRemis: p1.prixVente,
        beneficeTotal: p1.prixVente - p1.prixAchat,
        statut: "payee",
        paiements: [{ mode: "especes", montant: p1.prixVente }],
        clientId: createdCustomers[0]._id,
        clientNom: createdCustomers[0].nom,
        caissierId: gerant?._id,
        caissierNom: gerant?.nom || "Gérant Démo",
        clientOperationId: "seed-sale-0003",
        createdAt: new Date(),
      },
    ];
    for (const s of seedSales) {
      await SaleModel.create({ ...s, shopId });
    }
    console.log("  Ventes de demonstration creees".green);
  }

  const txCount = await CashTransactionModel.countDocuments({ shopId });
  if (txCount === 0) {
    await CashTransactionModel.insertMany([
      {
        shopId,
        type: "recette",
        libelle: "Encaissement VTE-2026-0001",
        montant: 35000,
        modePaiement: "especes",
        categorie: "ventes",
        origineType: "vente",
        auteurId: caissier?._id,
        auteurNom: caissier?.nom || "Caissier Démo",
        date: daysAgo(2),
      },
      {
        shopId,
        type: "recette",
        libelle: "Encaissement Mobile Money VTE-2026-0002",
        montant: 23000,
        modePaiement: "mobile_money",
        categorie: "ventes",
        origineType: "vente",
        auteurId: caissier?._id,
        auteurNom: caissier?.nom || "Caissier Démo",
        date: daysAgo(1),
      },
      {
        shopId,
        type: "depense",
        libelle: "Loyer mensuel local commercial",
        montant: 150000,
        modePaiement: "virement",
        categorie: "loyer",
        origineType: "manuel",
        auteurId: gerant?._id,
        auteurNom: gerant?.nom || "Gérant Démo",
        date: daysAgo(3),
      },
      {
        shopId,
        type: "depense",
        libelle: "Frais transport livraison fournisseur",
        montant: 12000,
        modePaiement: "especes",
        categorie: "transport",
        origineType: "manuel",
        auteurId: gerant?._id,
        auteurNom: gerant?.nom || "Gérant Démo",
        date: new Date(),
      },
    ]);
    console.log("  Transactions tresorerie creees".green);
  }

  // ── 10. Documents commerciaux (Devis / Factures clients) ────────────────
  const docCount = await DocumentModel.countDocuments({ shopId });
  if (docCount === 0 && createdCustomers[2] && products[0]) {
    const devTotal = products[0].prixVente * 5;
    const facTotal = products[1].prixVente * 4;
    await DocumentModel.insertMany([
      {
        shopId,
        type: DOCUMENT_TYPES.QUOTE,
        numero: "DEV-2026-0001",
        clientId: createdCustomers[2]._id,
        clientNom: createdCustomers[2].nom,
        clientTelephone: createdCustomers[2].telephone,
        clientAdresse: createdCustomers[2].adresse,
        lignes: [
          {
            produitId: products[0]._id,
            designation: products[0].nom,
            quantite: 5,
            prixUnitaire: products[0].prixVente,
            totalLigne: devTotal,
          },
        ],
        sousTotal: devTotal,
        montantTotal: devTotal,
        montantRestant: devTotal,
        statut: DOCUMENT_STATUS.PENDING,
        dateEmission: daysAgo(2),
        dateValidite: daysFromNow(14),
        creePar: gerant?._id,
      },
      {
        shopId,
        type: DOCUMENT_TYPES.INVOICE,
        numero: "FAC-2026-0001",
        clientId: createdCustomers[2]._id,
        clientNom: createdCustomers[2].nom,
        clientTelephone: createdCustomers[2].telephone,
        clientAdresse: createdCustomers[2].adresse,
        lignes: [
          {
            produitId: products[1]._id,
            designation: products[1].nom,
            quantite: 4,
            prixUnitaire: products[1].prixVente,
            totalLigne: facTotal,
          },
        ],
        sousTotal: facTotal,
        montantTotal: facTotal,
        montantPaye: facTotal,
        montantRestant: 0,
        statut: DOCUMENT_STATUS.PAID,
        dateEmission: daysAgo(5),
        dateEcheance: daysFromNow(25),
        datePaiement: daysAgo(4),
        creePar: gerant?._id,
      },
    ]);
    console.log("  Documents commerciaux crees".green);
  }

  // ── 11. Boîte à suggestions (Boutique T001) ─────────────────────────────
  const suggestionCount = await SuggestionModel.countDocuments({ shopId });
  if (suggestionCount === 0 && caissier && gerant) {
    await SuggestionModel.insertMany([
      {
        shopId,
        titre: "Raccourci clavier pour encaissement rapide",
        description: "Permettre d'appuyer sur F2 pour valider le panier directement en caisse.",
        module: "caisse",
        statut: SUGGESTION_STATUS.PLANNED,
        auteurId: caissier._id,
        auteurNom: caissier.nom,
        votants: [caissier._id, gerant._id],
        nombreVotes: 2,
      },
      {
        shopId,
        titre: "Alerte sonore sur seuil critique de stock",
        description: "Notifier le magasinier dès qu'un produit passe sous son seuil minimal.",
        module: "stock",
        statut: SUGGESTION_STATUS.ANALYSIS,
        auteurId: gerant._id,
        auteurNom: gerant.nom,
        votants: [gerant._id],
        nombreVotes: 1,
      },
    ]);
    console.log("  Suggestions creees".green);
  }

  // ── 12. Tickets Support (Plateforme + Interne) ──────────────────────────
  if (gerant && caissier && superAdmin) {
    const tickets = [
      {
        reference: "SA-001",
        niveau: "plateforme",
        shopId,
        shopNom: shopDemo.nom,
        auteurId: gerant._id,
        auteurNom: gerant.nom,
        auteurRole: gerant.role,
        sujet: "Demande d'activation du quota multi-caisses",
        description: "Nous ouvrons une deuxième caisse cette semaine sur T001.",
        categorie: "quota",
        priorite: TICKET_PRIORITY.HIGH,
        statut: TICKET_STATUS.IN_PROGRESS,
        reponses: [
          {
            auteurId: superAdmin._id,
            auteurNom: "Support Stockline",
            auteurRole: superAdmin.role,
            estSupport: true,
            texte: "Bonjour ! Votre plan Pro inclut déjà 10 utilisateurs. Vous pouvez créer le compte caissier dans Paramètres > Utilisateurs.",
            date: daysAgo(1),
          },
        ],
      },
      {
        reference: "INT-001",
        niveau: "interne",
        shopId,
        shopNom: shopDemo.nom,
        auteurId: caissier._id,
        auteurNom: caissier.nom,
        auteurRole: caissier.role,
        sujet: "Imprimante thermique à calibrer",
        description: "Le rouleau de tickets 80mm semble légèrement décalé.",
        categorie: "technique",
        priorite: TICKET_PRIORITY.NORMAL,
        statut: TICKET_STATUS.OPEN,
      },
    ];
    for (const t of tickets) {
      const exists = await TicketModel.findOne({ reference: t.reference });
      if (!exists) {
        await TicketModel.create(t);
      }
    }

    // ── 13. Conversations & Messages (Support + Équipe interne) ─────────
    const convCount = await ConversationModel.countDocuments();
    if (convCount === 0) {
      const convSupport = await ConversationModel.create({
        type: "support",
        shopId,
        shopNom: shopDemo.nom,
        titre: "Support — Boutique Démo Brazzaville",
        participants: [gerant._id],
        creePar: gerant._id,
        dernierMessage: {
          texte: "Merci pour votre réactivité sur la configuration !",
          auteurId: gerant._id,
          auteurNom: gerant.nom,
          date: daysAgo(1),
        },
      });
      await MessageModel.create({
        conversationId: convSupport._id,
        shopId,
        auteurId: gerant._id,
        auteurNom: gerant.nom,
        auteurRole: gerant.role,
        texte: "Bonjour l'équipe Stockline, tout fonctionne bien sur notre caisse.",
        luPar: [gerant._id],
      });
      await MessageModel.create({
        conversationId: convSupport._id,
        shopId,
        auteurId: superAdmin._id,
        auteurNom: "Support Stockline",
        auteurRole: superAdmin.role,
        texte: "Parfait ! N'hésitez pas à nous écrire ici en cas de besoin.",
        luPar: [superAdmin._id, gerant._id],
      });

      const convInterne = await ConversationModel.create({
        type: "direct",
        shopId,
        shopNom: shopDemo.nom,
        titre: "Équipe T001 — Caisse & Direction",
        participants: [gerant._id, caissier._id],
        creePar: gerant._id,
        dernierMessage: {
          texte: "Caisse prête pour l'ouverture de ce matin.",
          auteurId: caissier._id,
          auteurNom: caissier.nom,
          date: new Date(),
        },
      });
      await MessageModel.create({
        conversationId: convInterne._id,
        shopId,
        auteurId: caissier._id,
        auteurNom: caissier.nom,
        auteurRole: caissier.role,
        texte: "Caisse prête pour l'ouverture de ce matin.",
        luPar: [caissier._id],
      });
      console.log("  Conversations & messages crees".green);
    }

    // ── 14. Notifications ─────────────────────────────────────────────────
    const notifCount = await NotificationModel.countDocuments();
    if (notifCount === 0) {
      await NotificationModel.insertMany([
        {
          destinataireId: superAdmin._id,
          shopId: null,
          titre: "Nouvelle demande d'inscription",
          message: "Superette Mama Grace — Brazzaville a soumis une demande (Plan Pro).",
          categorie: NOTIFICATION_CATEGORIES.ACCOUNT,
          lien: "/platform/signup-requests",
          lu: false,
        },
        {
          destinataireId: superAdmin._id,
          shopId: null,
          titre: "Paiement en retard (12 jours)",
          message: "Pharmacie Vie & Santé n'a pas renouvelé son abonnement Starter (15 000 XAF).",
          categorie: NOTIFICATION_CATEGORIES.BILLING,
          lien: "/platform/billing",
          lu: false,
        },
        {
          destinataireId: gerant._id,
          shopId,
          titre: "Stock faible détecté",
          message: "Lait Concentré Bonnet Bleu 397g est sous le seuil d'alerte (8 restants).",
          categorie: NOTIFICATION_CATEGORIES.BUSINESS,
          lien: "/stock",
          lu: false,
        },
      ]);
      console.log("  Notifications creees".green);
    }
  }
}

module.exports = { seedDemoData };

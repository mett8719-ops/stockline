/**
 * Controleur de diffusion (broadcast) des notifications plateforme.
 * Permet au Super-Admin d'envoyer une alerte (panne, maintenance, securite)
 * a tous les utilisateurs ou a une cible precise (types de comptes / roles,
 * plans tarifaires, staff plateforme).
 */
const asyncHandler = require("../../../../../core/async-handler");
const AppError = require("../../../../../core/app-error");
const { success } = require("../../../../../core/response");
const { PLATFORM_ROLE_LIST, SHOP_ROLE_LIST } = require("../../../../../core/constants");
const UserModel = require("../../../../boutique/features/auth/model/user.model");
const ShopModel = require("../../shop/model/shop.model");
const NotificationModel = require("../../../../shared/features/notification/model/notification.model");

/** POST /platform/notifications/broadcast */
const broadcastNotification = asyncHandler(async (req, res) => {
  const {
    titre,
    message,
    categorie,
    cibleType,
    rolesCibles = [],
    plansCibles = [],
    statutsBoutique,
  } = req.validated.body;

  const userFilter = { actif: true };

  if (cibleType === "plateforme") {
    userFilter.role = { $in: PLATFORM_ROLE_LIST };
  } else if (cibleType === "boutiques") {
    userFilter.role = { $in: SHOP_ROLE_LIST };
    if (statutsBoutique?.length) {
      const shopIds = await ShopModel.find({ statut: { $in: statutsBoutique } }).distinct("_id");
      userFilter.shopId = { $in: shopIds };
    }
  } else if (cibleType === "roles") {
    if (!rolesCibles.length) {
      throw AppError.badRequest("Veuillez sélectionner au moins un type de compte (rôle).");
    }
    userFilter.role = { $in: rolesCibles };
  } else if (cibleType === "plans") {
    if (!plansCibles.length) {
      throw AppError.badRequest("Veuillez sélectionner au moins un plan tarifaire cible.");
    }
    const shopQuery = { planId: { $in: plansCibles } };
    if (statutsBoutique?.length) {
      shopQuery.statut = { $in: statutsBoutique };
    }
    const shopIds = await ShopModel.find(shopQuery).distinct("_id");
    userFilter.shopId = { $in: shopIds };
    userFilter.role = { $in: SHOP_ROLE_LIST };
  }

  const destinataires = await UserModel.find(userFilter).select("_id shopId").lean();

  if (destinataires.length === 0) {
    return success(
      res,
      { totalDestinataires: 0, titre, categorie, cibleType },
      200,
    );
  }

  const docs = destinataires.map((u) => ({
    destinataireId: u._id,
    shopId: u.shopId || null,
    titre,
    message,
    categorie,
    lien: "/notifications",
    meta: {
      broadcast: true,
      cibleType,
      emetteurId: req.user.id,
    },
  }));

  await NotificationModel.insertMany(docs, { ordered: false });

  // Diffusion temps reel via Socket.IO si disponible
  try {
    const realtime = require("../../../../../core/realtime.service");
    if (typeof realtime?.emitToUser === "function") {
      for (const u of destinataires) {
        realtime.emitToUser(String(u._id), "notification:new", {
          titre,
          message,
          categorie,
          broadcast: true,
        });
      }
    }
  } catch {
    // Socket.IO non initialise (ex: environnement de test)
  }

  return success(
    res,
    {
      totalDestinataires: destinataires.length,
      titre,
      categorie,
      cibleType,
    },
    201,
  );
});

module.exports = {
  broadcastNotification,
};

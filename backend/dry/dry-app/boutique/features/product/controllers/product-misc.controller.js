/**
 * Controleurs complementaires du module Produits.
 *
 * Regroupes ici car ce sont des actions courtes et connexes. Les actions
 * principales (create, list, update, delete) restent dans leurs propres
 * fichiers, conformement au patron du projet.
 */
const asyncHandler = require("../../../../../core/async-handler");
const AppError = require("../../../../../core/app-error");
const { success } = require("../../../../../core/response");
const { tenantScope, tenantPayload } = require("../../../../../core/tenant-guard");

const ProductModel = require("../model/product.model");
const CategoryModel = require("../../category/model/category.model");
const UnitModel = require("../../unit/model/unit.model");
const StockMovementModel = require("../../stock/model/stock-movement.model");

const DEFAULT_CATEGORIES = [
  { nom: "Fruits", couleur: "#16a34a", ordre: 1 },
  { nom: "Légumes", couleur: "#22c55e", ordre: 2 },
  { nom: "Céréales", couleur: "#eab308", ordre: 3 },
  { nom: "Tubercules", couleur: "#f97316", ordre: 4 },
  { nom: "Alimentation", couleur: "#0ea5e9", ordre: 5 },
  { nom: "Boissons", couleur: "#2563eb", ordre: 6 },
  { nom: "Hygiène", couleur: "#9333ea", ordre: 7 },
];

const DEFAULT_UNITS = [
  { nom: "Pièce", ordre: 1 },
  { nom: "Kilogramme (kg)", ordre: 2 },
  { nom: "Sac", ordre: 3 },
  { nom: "Litre", ordre: 4 },
  { nom: "Carton", ordre: 5 },
  { nom: "Boîte", ordre: 6 },
  { nom: "Bidon", ordre: 7 },
  { nom: "Paquet", ordre: 8 },
  { nom: "Bouteille", ordre: 9 },
];

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
const ShopModel = require("../../../../platform/features/shop/model/shop.model");
const stockService = require("../../stock/model/stock.service");

/** GET /products/:id — Fiche produit avec ses 20 derniers mouvements. */
const getOne = asyncHandler(async (req, res) => {
  const produit = await ProductModel.findOne(
    tenantScope(req, { _id: req.validated.params.id })
  ).lean({ virtuals: true });

  if (!produit) throw AppError.notFound("Produit introuvable");

  const mouvements = await StockMovementModel.find(
    tenantScope(req, { produitId: produit._id })
  )
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return success(res, { ...produit, derniersMouvements: mouvements });
});

/**
 * GET /products/barcode/:code — Recherche par code-barres (scan en caisse).
 *
 * Doit repondre en quelques millisecondes : le caissier scanne, le produit
 * doit apparaitre dans le panier immediatement. L'index composite
 * { shopId, codeBarre } est indispensable ici.
 */
const findByBarcode = asyncHandler(async (req, res) => {
  const produit = await ProductModel.findOne(
    tenantScope(req, { codeBarre: req.params.code, actif: true })
  ).lean({ virtuals: true });

  if (!produit) {
    throw AppError.notFound("Aucun produit ne correspond a ce code-barres");
  }

  return success(res, produit);
});

/**
 * POST /products/import — Import en masse depuis Excel/CSV.
 *
 * Le frontend envoie le tableau deja parse. Chaque ligne est traitee
 * INDEPENDAMMENT : une ligne fautive n'annule pas les autres. Le rapport
 * detaille precisement ce qui a ete cree, ignore ou rejete.
 */
const importBulk = asyncHandler(async (req, res) => {
  const { produits } = req.validated.body;

  // ── Verification du quota AVANT de commencer ────────────────────────
  const boutique = await ShopModel.findById(req.user.shopId)
    .populate("planId", "nom quotas")
    .lean();

  const quota = boutique?.planId?.quotas?.produits;
  const nombreActuel = await ProductModel.countDocuments(
    tenantScope(req, { actif: true })
  );

  if (quota && quota !== -1 && nombreActuel + produits.length > quota) {
    throw new AppError(
      `Import impossible : votre plan est limite a ${quota} produits ` +
      `(${nombreActuel} deja enregistres, ${produits.length} a importer).`,
      403, "QUOTA_EXCEEDED"
    );
  }

  const rapport = { crees: 0, ignores: [], erreurs: [] };

  for (const [index, ligne] of produits.entries()) {
    try {
      // Validation de la longueur du SKU (alignee sur la limite de 40 caracteres du produit)
      if (ligne.sku && ligne.sku.length > 40) {
        rapport.erreurs.push({
          ligne: index + 1,
          nom: ligne.nom,
          raison: "La reference (SKU) depasse la limite autorisee de 40 caracteres",
        });
        continue;
      }

      // Doublon de reference : on ignore sans faire echouer l'import
      if (ligne.sku) {
        const existe = await ProductModel.findOne(
          tenantScope(req, { sku: ligne.sku })
        ).lean();

        if (existe) {
          rapport.ignores.push({
            ligne: index + 1,
            nom: ligne.nom,
            raison: "Reference deja existante",
          });
          continue;
        }
      }

      // Categorie creee a la volee si elle n'existe pas
      let categorieId;
      if (ligne.categorieNom) {
        const categorie = await CategoryModel.findOneAndUpdate(
          tenantScope(req, { nom: ligne.categorieNom }),
          { $setOnInsert: tenantPayload(req, { nom: ligne.categorieNom }) },
          { upsert: true, new: true }
        );
        categorieId = categorie._id;
      }

      const produit = await ProductModel.create(
        tenantPayload(req, {
          nom: ligne.nom,
          sku: ligne.sku,
          codeBarre: ligne.codeBarre,
          categorieId,
          categorieNom: ligne.categorieNom,
          unite: ligne.unite || "piece",
          prixAchat: ligne.prixAchat,
          prixVente: ligne.prixVente,
          seuilAlerte: ligne.seuilAlerte || 0,
          stockActuel: 0,
        })
      );

      if (ligne.stockInitial > 0) {
        await stockService.enregistrerMouvement(req, {
          produitId: produit._id,
          type: "entree",
          quantite: ligne.stockInitial,
          raison: "Import initial du catalogue",
          referenceType: "manuel",
        });
      }

      rapport.crees += 1;
    } catch (e) {
      rapport.erreurs.push({
        ligne: index + 1,
        nom: ligne.nom,
        raison: e.message,
      });
    }
  }

  await ShopModel.updateOne(
    { _id: req.user.shopId },
    {
      $inc: { "compteurs.produits": rapport.crees },
      $set: { "etapesOnboarding.premierProduit": rapport.crees > 0 },
    }
  );

  return success(res, rapport, 201);
});

/** GET /products/export — Export complet (le CSV est genere cote client). */
const exportAll = asyncHandler(async (req, res) => {
  const produits = await ProductModel.find(tenantScope(req, { actif: true }))
    .sort("nom")
    .select(
      "nom sku codeBarre categorieNom unite prixAchat prixVente stockActuel seuilAlerte"
    )
    .lean({ virtuals: true });

  return success(res, produits);
});

/** GET /categories — Categories avec le nombre de produits de chacune. */
const listCategories = asyncHandler(async (req, res) => {
  let categories = await CategoryModel.find(tenantScope(req, { actif: true }))
    .sort({ ordre: 1, nom: 1 })
    .lean();

  if (categories.length === 0) {
    await CategoryModel.insertMany(
      DEFAULT_CATEGORIES.map((c) => tenantPayload(req, c)),
      { ordered: false },
    ).catch(() => {});
    categories = await CategoryModel.find(tenantScope(req, { actif: true }))
      .sort({ ordre: 1, nom: 1 })
      .lean();
  }

  /**
   * Comptage groupe en UNE seule requete d'agregation, plutot qu'un
   * countDocuments par categorie. Avec 20 categories, on economise
   * 19 aller-retours vers la base.
   */
  const comptages = await ProductModel.aggregate([
    { $match: tenantScope(req, { actif: true }) },
    { $group: { _id: "$categorieId", total: { $sum: 1 } } },
  ]);

  const parId = new Map(comptages.map((c) => [String(c._id), c.total]));

  return success(
    res,
    categories.map((c) => ({
      ...c,
      nombreProduits: parId.get(String(c._id)) || 0,
    }))
  );
});

/** POST /categories — Creation d'une categorie (insensible a la casse). */
const createCategory = asyncHandler(async (req, res) => {
  const nom = req.validated.body.nom;
  const existe = await CategoryModel.findOne(
    tenantScope(req, {
      nom: { $regex: new RegExp(`^${escapeRegex(nom)}$`, "i") },
    }),
  ).lean();

  if (existe) throw AppError.conflict("Cette catégorie existe déjà");

  const categorie = await CategoryModel.create(
    tenantPayload(req, req.validated.body)
  );

  return success(res, categorie, 201);
});

/** GET /units — Liste des unites de mesure de la boutique. */
const listUnits = asyncHandler(async (req, res) => {
  let units = await UnitModel.find(tenantScope(req, { actif: true }))
    .sort({ ordre: 1, nom: 1 })
    .lean();

  if (units.length === 0) {
    await UnitModel.insertMany(
      DEFAULT_UNITS.map((u) => tenantPayload(req, u)),
      { ordered: false },
    ).catch(() => {});
    units = await UnitModel.find(tenantScope(req, { actif: true }))
      .sort({ ordre: 1, nom: 1 })
      .lean();
  }

  return success(res, units);
});

/** POST /units — Creation d'une unite de mesure (insensible a la casse). */
const createUnit = asyncHandler(async (req, res) => {
  const nom = req.validated.body.nom;
  const existe = await UnitModel.findOne(
    tenantScope(req, {
      nom: { $regex: new RegExp(`^${escapeRegex(nom)}$`, "i") },
    }),
  ).lean();

  if (existe) throw AppError.conflict("Cette unité existe déjà");

  const unit = await UnitModel.create(tenantPayload(req, req.validated.body));
  return success(res, unit, 201);
});

module.exports = {
  getOne,
  findByBarcode,
  importBulk,
  exportAll,
  listCategories,
  createCategory,
  listUnits,
  createUnit,
};

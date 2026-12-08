const mongoose = require("mongoose");
const { tenantScope, tenantPayload } = require("../../../../core/tenant-guard");
const ProductModel = require("./model/product.model");
const CategoryModel = require("../category/model/category.model");
const UnitModel = require("../unit/model/unit.model");

describe("ET-08 — Isolation Multi-Tenant entre 2 boutiques distinctes", () => {
  const shopA = new mongoose.Types.ObjectId();
  const shopB = new mongoose.Types.ObjectId();

  const reqShopA = { shopId: shopA, user: { id: "user-a", shopId: shopA } };
  const reqShopB = { shopId: shopB, user: { id: "user-b", shopId: shopB } };

  it("tenantScope force le shopId de la boutique A même si un autre shopId est injecté", () => {
    const scoped = tenantScope(reqShopA, { _id: "prod-1", shopId: shopB });
    expect(String(scoped.shopId)).toBe(String(shopA));
    expect(scoped._id).toBe("prod-1");
  });

  it("tenantScope isole strictement les filtres de la boutique B de ceux de la boutique A", () => {
    const filterA = tenantScope(reqShopA, { actif: true });
    const filterB = tenantScope(reqShopB, { actif: true });
    expect(String(filterA.shopId)).not.toBe(String(filterB.shopId));
  });

  it("tenantPayload écrase toute tentative d'usurpation de shopId à la création", () => {
    const payload = tenantPayload(reqShopA, { nom: "Riz", shopId: shopB });
    expect(String(payload.shopId)).toBe(String(shopA));
    expect(payload.nom).toBe("Riz");
  });

  it("tenantScope rejette une requête sans shopId (ex: staff plateforme sans tenant)", () => {
    expect(() => tenantScope({ user: { id: "admin" } }, {})).toThrow();
  });

  it("les modèles métier (Product, Category, Unit) imposent shopId via tenantPlugin", () => {
    for (const Model of [ProductModel, CategoryModel, UnitModel]) {
      expect(Model.schema.path("shopId")).toBeDefined();
      expect(Model.schema.path("shopId").isRequired).toBe(true);
    }
  });
});

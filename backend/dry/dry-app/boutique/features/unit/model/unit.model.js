/**
 * UNITE de mesure des produits (Kilogramme (kg), Sac, Litre, Pièce, Carton...).
 * Isolée par boutique (tenantPlugin) avec unicité du nom par boutique.
 */
const mongoose = require("mongoose");
const tenantPlugin = require("../../../../../core/tenant.plugin");

const unitSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true, trim: true, maxlength: 40 },
    ordre: { type: Number, default: 0 },
    actif: { type: Boolean, default: true },
  },
  { timestamps: true },
);

unitSchema.plugin(tenantPlugin);
unitSchema.index({ shopId: 1, nom: 1 }, { unique: true });

module.exports = mongoose.model("boutique-unit", unitSchema);

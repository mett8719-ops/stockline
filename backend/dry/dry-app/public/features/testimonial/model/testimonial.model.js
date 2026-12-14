/**
 * TEMOIGNAGE client affiche sur la landing page publique.
 * Seuls les temoignages `publie: true` sont exposes sur `/api/v1/public/testimonials`.
 */
const mongoose = require("mongoose");

const testimonialSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true, trim: true, maxlength: 100 },
    boutique: { type: String, required: true, trim: true, maxlength: 120 },
    ville: { type: String, trim: true, maxlength: 80, default: "" },
    citation: { type: String, required: true, trim: true, maxlength: 600 },
    note: { type: Number, min: 1, max: 5, default: 5 },
    publie: { type: Boolean, default: true, index: true },
    ordre: { type: Number, default: 0 },
  },
  { timestamps: true },
);

testimonialSchema.index({ publie: 1, ordre: 1, createdAt: -1 });

module.exports = mongoose.model("public-testimonial", testimonialSchema);

const asyncHandler = require("../../../../../core/async-handler");
const AppError = require("../../../../../core/app-error");
const { success } = require("../../../../../core/response");
const TestimonialModel = require("../model/testimonial.model");

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "CL"
  );
}

/** GET /public/testimonials — Liste des temoignages publies. */
const listPublicTestimonials = asyncHandler(async (_req, res) => {
  const items = await TestimonialModel.find({ publie: true })
    .sort({ ordre: 1, createdAt: -1 })
    .limit(12)
    .lean();

  const formatted = items.map((t) => ({
    id: String(t._id),
    initials: getInitials(t.nom),
    name: t.nom,
    business: t.boutique,
    city: t.ville || "",
    quote: t.citation,
    rating: t.note ?? 5,
  }));

  return success(res, formatted);
});

/** GET /platform/testimonials — Liste complete pour la console admin. */
const listAdminTestimonials = asyncHandler(async (_req, res) => {
  const items = await TestimonialModel.find().sort({ ordre: 1, createdAt: -1 }).lean();
  return success(res, items);
});

/** POST /platform/testimonials — Ajouter un vrai temoignage. */
const createTestimonial = asyncHandler(async (req, res) => {
  const item = await TestimonialModel.create(req.validated.body);
  return success(res, item, 201);
});

/** PATCH /platform/testimonials/:id — Modifier ou publier/masquer. */
const updateTestimonial = asyncHandler(async (req, res) => {
  const item = await TestimonialModel.findByIdAndUpdate(
    req.validated.params.id,
    req.validated.body,
    { new: true, runValidators: true },
  );
  if (!item) throw AppError.notFound("Témoignage introuvable");
  return success(res, item);
});

/** DELETE /platform/testimonials/:id — Supprimer un temoignage. */
const deleteTestimonial = asyncHandler(async (req, res) => {
  const item = await TestimonialModel.findByIdAndDelete(req.validated.params.id);
  if (!item) throw AppError.notFound("Témoignage introuvable");
  return success(res, { id: String(item._id) });
});

module.exports = {
  listPublicTestimonials,
  listAdminTestimonials,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
};

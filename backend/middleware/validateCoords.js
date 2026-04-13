// ─── Coordinate Validation Middleware ────────────────────────────────────────
//
//  Validates [lng, lat] coordinates from query params.
//  GeoJSON standard: [longitude, latitude]
//  lng ∈ [-180, 180], lat ∈ [-90, 90]
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Validates lng/lat query params when present.
 * Attaches parsed floats to req.validatedCoords if valid.
 */
function validateCoordinates(req, res, next) {
  const { lng, lat } = req.query;

  if (lng !== undefined && lat !== undefined) {
    const lngF = parseFloat(lng);
    const latF = parseFloat(lat);

    if (
      isNaN(lngF) ||
      isNaN(latF) ||
      lngF < -180 ||
      lngF > 180 ||
      latF < -90 ||
      latF > 90
    ) {
      return res.status(400).json({
        success: false,
        message: 'Coordinates must be valid: lng ∈ [-180, 180], lat ∈ [-90, 90]',
      });
    }

    req.validatedCoords = { lng: lngF, lat: latF };
  }

  next();
}

module.exports = { validateCoordinates };

function normalizeText(text) {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

function buildVerificationPreview(text) {
  return {
    normalizedText: normalizeText(text),
    matchedFields: {},
  };
}

module.exports = {
  normalizeText,
  buildVerificationPreview,
};

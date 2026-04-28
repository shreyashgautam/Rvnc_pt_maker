const { extractTextFromImage } = require("./ocr");
const {
  extractFinishValues,
  extractKillsFromText,
  extractPositionFromText,
  extractSummedSquadKills,
  normalizeOcrText,
} = require("../utils/regex");

function buildVerificationPreview(text, killMatch = null, positionMatch = null, extras = {}) {
  return {
    normalizedText: normalizeOcrText(text),
    matchedFields: {
      ...(killMatch
        ? {
            kills: killMatch.kills,
            killPattern: killMatch.patternName,
            killMatchedText: killMatch.matchedText,
          }
        : {}),
      ...(positionMatch
        ? {
            position: positionMatch.position,
            positionPattern: positionMatch.patternName,
            positionMatchedText: positionMatch.matchedText,
          }
        : {}),
    },
    ...extras,
  };
}

async function verifySubmission({ imageUrl, submittedKills, submittedPosition }) {
  let ocrResult;

  try {
    ocrResult = await extractTextFromImage(imageUrl);
  } catch (error) {
    return {
      verified: false,
      status: "ocr_failed",
      detectedKills: null,
      detectedPosition: null,
      error: error.message,
      preview: buildVerificationPreview(""),
    };
  }

  const normalizedText = normalizeOcrText(ocrResult.text);

  if (!normalizedText) {
    return {
      verified: false,
      status: "unreadable_image",
      detectedKills: null,
      detectedPosition: null,
      preview: buildVerificationPreview(""),
      confidence: ocrResult.confidence,
    };
  }

  const perPassResults = (ocrResult.passes || []).map((pass) => {
    const passText = normalizeOcrText(pass.text);

    return {
      source: pass.name,
      confidence: pass.confidence,
      normalizedText: passText,
      directMatch: extractKillsFromText(passText),
      squadSumMatch: extractSummedSquadKills(passText),
      positionMatch: extractPositionFromText(passText),
      finishValues: extractFinishValues(passText),
    };
  });

  const exactVerifiedPass = perPassResults.find(
    (pass) =>
      (pass.squadSumMatch?.kills ?? pass.directMatch?.kills) === submittedKills &&
      pass.positionMatch?.position === submittedPosition
  );

  if (exactVerifiedPass) {
    const bestKillMatch = exactVerifiedPass.squadSumMatch || exactVerifiedPass.directMatch;

    return {
      verified: true,
      status: "verified",
      detectedKills: bestKillMatch.kills,
      detectedPosition: exactVerifiedPass.positionMatch.position,
      confidence: exactVerifiedPass.confidence,
      preview: buildVerificationPreview(
        exactVerifiedPass.normalizedText,
        bestKillMatch,
        exactVerifiedPass.positionMatch,
        {
          source: exactVerifiedPass.source,
          finishValues: exactVerifiedPass.finishValues,
        }
      ),
    };
  }

  const killMatch = extractKillsFromText(normalizedText);
  const squadSumMatch = extractSummedSquadKills(normalizedText);
  const positionMatch = extractPositionFromText(normalizedText);

  if (!killMatch && !squadSumMatch && !positionMatch) {
    return {
      verified: false,
      status: "verification_data_not_found",
      detectedKills: null,
      detectedPosition: null,
      preview: buildVerificationPreview(normalizedText, null, null, {
        perPassResults: perPassResults.map((pass) => ({
          source: pass.source,
          confidence: pass.confidence,
          finishValues: pass.finishValues,
          position: pass.positionMatch?.position ?? null,
        })),
      }),
      confidence: ocrResult.confidence,
    };
  }

  const bestMatch =
    squadSumMatch && squadSumMatch.values.length >= 2 ? squadSumMatch : killMatch;
  const verified =
    Boolean(bestMatch) &&
    Boolean(positionMatch) &&
    bestMatch.kills === submittedKills &&
    positionMatch.position === submittedPosition;

  let status = "mismatch";
  if (!bestMatch && positionMatch) {
    status = "kills_not_found";
  } else if (bestMatch && !positionMatch) {
    status = "position_not_found";
  } else if (bestMatch && positionMatch) {
    status = "mismatch";
  }

  return {
    verified,
    status: verified ? "verified" : status,
    detectedKills: bestMatch?.kills ?? null,
    detectedPosition: positionMatch?.position ?? null,
    confidence: ocrResult.confidence,
    preview: buildVerificationPreview(normalizedText, bestMatch, positionMatch, {
      perPassResults: perPassResults.map((pass) => ({
        source: pass.source,
        confidence: pass.confidence,
        finishValues: pass.finishValues,
        position: pass.positionMatch?.position ?? null,
      })),
    }),
  };
}

module.exports = {
  buildVerificationPreview,
  verifySubmission,
};

function normalizeOcrText(text) {
  return text.replace(/\r/g, "\n").replace(/[ \t]+/g, " ").trim().toLowerCase();
}

const KILL_PATTERNS = [
  {
    name: "finishes_after_keyword",
    regex: /\bfinishes\s*[:\-]?\s*(\d+)\b/gi,
    score: 100,
  },
  {
    name: "finishes_before_keyword",
    regex: /\b(\d+)\s*finishes\b/gi,
    score: 95,
  },
  {
    name: "kills_after_keyword",
    regex: /\bkills?\s*[:\-]?\s*(\d+)\b/gi,
    score: 85,
  },
  {
    name: "kills_before_keyword",
    regex: /\b(\d+)\s*kills?\b/gi,
    score: 80,
  },
];

function extractPatternCandidates(text, pattern) {
  const candidates = [];

  for (const match of text.matchAll(pattern.regex)) {
    const kills = Number.parseInt(match[1], 10);

    if (Number.isNaN(kills)) {
      continue;
    }

    candidates.push({
      kills,
      matchedText: match[0],
      patternName: pattern.name,
      score: pattern.score,
      index: match.index ?? Number.MAX_SAFE_INTEGER,
    });
  }

  return candidates;
}

function extractKillsFromText(text) {
  const normalizedText = normalizeOcrText(text);
  const candidates = KILL_PATTERNS.flatMap((pattern) =>
    extractPatternCandidates(normalizedText, pattern)
  );

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    return left.index - right.index;
  });

  return {
    ...candidates[0],
    candidates,
  };
}

function extractFinishValues(text) {
  const normalizedText = normalizeOcrText(text);
  const values = [];
  const regex = /\bfinishes\s*[:\-]?\s*(\d+)\b/gi;

  for (const match of normalizedText.matchAll(regex)) {
    const value = Number.parseInt(match[1], 10);

    if (!Number.isNaN(value)) {
      values.push(value);
    }
  }

  return values;
}

function extractSummedSquadKills(text) {
  const finishValues = extractFinishValues(text);

  if (finishValues.length < 2) {
    return null;
  }

  const selectedValues = finishValues.slice(0, 4);

  return {
    kills: selectedValues.reduce((sum, value) => sum + value, 0),
    matchedText: selectedValues.join(" + "),
    patternName: "summed_finishes",
    values: selectedValues,
  };
}

const POSITION_PATTERNS = [
  {
    name: "hash_position",
    regex: /#\s*(\d{1,2})\b/gi,
    score: 110,
  },
  {
    name: "slash_position",
    regex: /#?\s*(\d{1,2})\s*\/\s*(\d{1,2})\b/gi,
    score: 105,
    captureIndex: 1,
  },
  {
    name: "position_after_keyword",
    regex: /\bposition\s*[:\-]?\s*(\d{1,2})\b/gi,
    score: 95,
  },
  {
    name: "winner_banner",
    regex: /\bwinner winner chicken dinner\b/gi,
    score: 120,
    fixedValue: 1,
  },
];

function extractPositionCandidates(text) {
  const normalizedText = normalizeOcrText(text);
  const candidates = [];

  for (const pattern of POSITION_PATTERNS) {
    for (const match of normalizedText.matchAll(pattern.regex)) {
      const position =
        pattern.fixedValue ??
        Number.parseInt(match[pattern.captureIndex ?? 1], 10);

      if (Number.isNaN(position) || position < 1 || position > 25) {
        continue;
      }

      candidates.push({
        position,
        matchedText: match[0],
        patternName: pattern.name,
        score: pattern.score,
        index: match.index ?? Number.MAX_SAFE_INTEGER,
      });
    }
  }

  return candidates;
}

function extractPositionFromText(text) {
  const candidates = extractPositionCandidates(text);

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    return left.index - right.index;
  });

  return {
    ...candidates[0],
    candidates,
  };
}

module.exports = {
  extractFinishValues,
  extractKillsFromText,
  extractPositionCandidates,
  extractPositionFromText,
  extractSummedSquadKills,
  KILL_PATTERNS,
  normalizeOcrText,
};

const { createWorker, PSM, setLogging } = require("tesseract.js");
const { buildOcrImageVariants } = require("./imageProcessor");

setLogging(false);

let workerPromise = null;

async function initializeWorker() {
  const worker = await createWorker("eng");
  await worker.setParameters({
    preserve_interword_spaces: "1",
    tessedit_pageseg_mode: PSM.SPARSE_TEXT,
  });
  return worker;
}

async function getWorker() {
  if (!workerPromise) {
    workerPromise = initializeWorker().catch((error) => {
      workerPromise = null;
      throw error;
    });
  }

  return workerPromise;
}

async function extractTextFromImage(imageUrl) {
  if (!imageUrl) {
    throw new Error("Image URL is required for OCR.");
  }

  const processedImage = await buildOcrImageVariants(imageUrl);
  const worker = await getWorker();
  const passes = [];

  for (const variant of processedImage.variants) {
    const {
      data: { text = "", confidence = null } = {},
    } = await worker.recognize(variant.buffer);

    passes.push({
      name: variant.name,
      text: text.trim(),
      confidence,
      region: variant.region,
    });
  }

  return {
    text: passes.map((pass) => pass.text).filter(Boolean).join("\n"),
    passes,
    confidence:
      passes.reduce((best, pass) => Math.max(best, pass.confidence || 0), 0) || null,
    metadata: processedImage.metadata,
  };
}

module.exports = {
  extractTextFromImage,
};

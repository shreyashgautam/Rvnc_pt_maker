const sharp = require("sharp");

async function fetchImageBuffer(imageUrl) {
  const response = await fetch(imageUrl);

  if (!response.ok) {
    throw new Error(`Failed to download image for OCR. HTTP ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.startsWith("image/")) {
    throw new Error("The submitted attachment is not a readable image.");
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

function buildExtractRegion(metadata, region) {
  const width = metadata.width || 0;
  const height = metadata.height || 0;
  const left = Math.max(0, Math.floor(width * region.left));
  const top = Math.max(0, Math.floor(height * region.top));
  const extractWidth = Math.max(1, Math.floor(width * region.width));
  const extractHeight = Math.max(1, Math.floor(height * region.height));

  return {
    left,
    top,
    width: Math.min(extractWidth, Math.max(1, width - left)),
    height: Math.min(extractHeight, Math.max(1, height - top)),
  };
}

async function createProcessedVariant(originalBuffer, metadata, options) {
  let pipeline = sharp(originalBuffer, { failOn: "none" });

  if (options.region) {
    pipeline = pipeline.extract(buildExtractRegion(metadata, options.region));
  }

  pipeline = pipeline.grayscale().normalize();

  if (options.threshold !== undefined) {
    pipeline = pipeline.threshold(options.threshold);
  } else {
    pipeline = pipeline.linear(options.contrast ?? 1.35, options.brightness ?? -10);
  }

  const targetWidth = options.targetWidth ?? 2600;
  const buffer = await pipeline
    .resize({
      width: targetWidth,
      fit: "inside",
      withoutEnlargement: false,
    })
    .sharpen({ sigma: 1.2 })
    .png()
    .toBuffer();

  return {
    name: options.name,
    buffer,
    region: options.region || null,
  };
}

async function buildOcrImageVariants(imageUrl) {
  const originalBuffer = await fetchImageBuffer(imageUrl);
  const metadata = await sharp(originalBuffer, { failOn: "none" }).metadata();
  const variantDefinitions = [
    {
      name: "full-default",
      targetWidth: 2600,
      contrast: 1.3,
      brightness: -8,
    },
    {
      name: "full-threshold",
      targetWidth: 2800,
      threshold: 165,
    },
    {
      name: "scoreboard-strip",
      targetWidth: 3200,
      contrast: 1.45,
      brightness: -14,
      region: { left: 0.12, top: 0.62, width: 0.76, height: 0.24 },
    },
    {
      name: "scoreboard-strip-threshold",
      targetWidth: 3400,
      threshold: 150,
      region: { left: 0.12, top: 0.62, width: 0.76, height: 0.24 },
    },
    {
      name: "position-banner",
      targetWidth: 2200,
      contrast: 1.55,
      brightness: -18,
      region: { left: 0.0, top: 0.0, width: 0.24, height: 0.18 },
    },
    {
      name: "position-banner-threshold",
      targetWidth: 2400,
      threshold: 135,
      region: { left: 0.0, top: 0.0, width: 0.24, height: 0.18 },
    },
  ];

  const variants = await Promise.all(
    variantDefinitions.map((variant) =>
      createProcessedVariant(originalBuffer, metadata, variant)
    )
  );

  return {
    variants,
    metadata: {
      originalWidth: metadata.width || null,
      originalHeight: metadata.height || null,
    },
  };
}

module.exports = {
  buildOcrImageVariants,
  fetchImageBuffer,
};

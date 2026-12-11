// The models and precisions the trial compares, pinned to a revision.
// `combined`: the only published export holds the image and text encoders in one file,
// so the image is read through the whole model, fed a fixed one-word text.
export const MODELS = [
  { key: 'siglip', id: 'Xenova/siglip-base-patch16-224', revision: '4649052661e53c7000355844105f8a1792088239', dtypes: ['q8', 'q4f16'] },
  { key: 'siglip2', id: 'onnx-community/siglip2-base-patch16-224-ONNX', revision: 'dedd1e35000301332db9d8d769b3c0f9d5af72ad', dtypes: ['q8', 'q4f16'] },
  {
    key: 'tinyclip',
    id: 'onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX',
    revision: '9463a9c508a344c837ffefe9d724f3827bf2dc79',
    dtypes: ['q8', 'fp16', 'q4f16'],
    combined: true,
  },
  {
    // TinyCLIP's image encoder cut out of the combined file by extract-vision.py: the
    // same weights, so its Node scores are TinyCLIP's own.
    key: 'tinyclipVision',
    id: 'local/tinyclip-vision',
    dtypes: ['q8'],
    visionOnly: true,
    sameAs: 'tinyclip',
  },
];

/** The precision each score is compared against: full precision. */
export const REFERENCE_DTYPE = 'fp32';

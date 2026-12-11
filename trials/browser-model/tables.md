### Node (CPU of this machine, all its threads)

| model | precision | inference per image (ms) | calmEnergetic vs SigLIP fp32 | classicModern vs SigLIP fp32 | structuredLoose vs SigLIP fp32 | organicGeometric vs SigLIP fp32 | calmEnergetic vs own fp32 | classicModern vs own fp32 | structuredLoose vs own fp32 | organicGeometric vs own fp32 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| siglip | fp32 | 98 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| siglip | q8 | 44 | 0.96 | 0.98 | 0.97 | 0.99 | 0.96 | 0.98 | 0.97 | 0.99 |
| siglip | q4f16 | 116 | 0.97 | 0.99 | 0.94 | 0.98 | 0.97 | 0.99 | 0.94 | 0.98 |
| siglip2 | fp32 | 106 | 0.86 | 0.80 | 0.65 | 0.92 | 1.00 | 1.00 | 1.00 | 1.00 |
| siglip2 | q8 | 44 | 0.79 | 0.75 | 0.37 | 0.82 | 0.89 | 0.94 | 0.79 | 0.84 |
| siglip2 | q4f16 | 98 | 0.81 | 0.82 | 0.52 | 0.88 | 0.95 | 0.98 | 0.92 | 0.94 |
| tinyclip | fp32 | 14 | 0.80 | 0.65 | 0.18 | 0.49 | 1.00 | 1.00 | 1.00 | 1.00 |
| tinyclip | q8 | 8 | 0.79 | 0.66 | 0.19 | 0.51 | 0.99 | 0.98 | 0.99 | 0.99 |
| tinyclip | fp16 | 16 | 0.80 | 0.65 | 0.18 | 0.49 | 1.00 | 1.00 | 1.00 | 1.00 |
| tinyclip | q4f16 | 15 | 0.76 | 0.68 | 0.26 | 0.47 | 0.93 | 0.98 | 0.95 | 0.98 |

## Runtime build: asyncify

Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36; adapter apple metal-3; cross-origin isolated: true; 2026-12-11T20:10:59.409Z.

### Weight and time

| candidate | MB received | load (ms) | inference per image (ms) | decode + prepare + inference (ms) |
| --- | --- | --- | --- | --- |
| tinyclip q8 webgpu | 48.6 | 708 | 84 | 112 |
| tinyclip q8 wasm | 24.3 | 193 | 32 | 53 |
| tinyclip fp16 webgpu | 94.4 | 335 | 16 | 43 |
| tinyclip fp16 wasm | 47.2 | 311 | 33 | 53 |
| tinyclip q4f16 webgpu | 64.2 | 278 | 15 | 42 |
| tinyclip q4f16 wasm | 32.1 | 261 | 38 | 58 |

### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclip q8 webgpu | 0.78 | 0.67 | 0.29 | 0.53 |
| tinyclip q8 wasm | 0.77 | 0.66 | 0.27 | 0.55 |
| tinyclip fp16 webgpu | 0.80 | 0.68 | 0.24 | 0.51 |
| tinyclip fp16 wasm | 0.79 | 0.68 | 0.25 | 0.51 |
| tinyclip q4f16 webgpu | 0.77 | 0.72 | 0.31 | 0.48 |
| tinyclip q4f16 wasm | 0.76 | 0.72 | 0.30 | 0.49 |

### Rank agreement with the same model at fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclip q8 webgpu | 0.96 | 0.99 | 0.97 | 0.91 |
| tinyclip q8 wasm | 0.95 | 0.99 | 0.97 | 0.94 |
| tinyclip fp16 webgpu | 0.96 | 0.98 | 0.98 | 0.96 |
| tinyclip fp16 wasm | 0.96 | 0.98 | 0.98 | 0.96 |
| tinyclip q4f16 webgpu | 0.92 | 0.97 | 0.95 | 0.94 |
| tinyclip q4f16 wasm | 0.91 | 0.97 | 0.95 | 0.94 |

### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26

| candidate | path | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- | --- |
| tinyclip q8 webgpu | pixels prepared by Node | 0.003 · 2 · 17 | 0.002 · 1 · 4 | 0.003 · 3 · 12 | 0.004 · 3 · 12 |
| tinyclip q8 webgpu | image decoded by the browser | 0.013 · 6 · 17 | 0.007 · 2 · 10 | 0.010 · 5 · 19 | 0.011 · 5 · 23 |
| tinyclip q8 wasm | pixels prepared by Node | 0.004 · 3 · 10 | 0.003 · 2 · 10 | 0.002 · 2 · 13 | 0.004 · 2 · 11 |
| tinyclip q8 wasm | image decoded by the browser | 0.014 · 6 · 17 | 0.007 · 4 · 10 | 0.010 · 4 · 17 | 0.010 · 6 · 21 |
| tinyclip fp16 webgpu | pixels prepared by Node | 0.001 · 1 · 6 | 0.001 · 0 · 0 | 0.000 · 1 · 2 | 0.001 · 2 · 7 |
| tinyclip fp16 webgpu | image decoded by the browser | 0.017 · 6 · 16 | 0.009 · 4 · 21 | 0.013 · 4 · 20 | 0.009 · 5 · 19 |
| tinyclip fp16 wasm | pixels prepared by Node | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 |
| tinyclip fp16 wasm | image decoded by the browser | 0.017 · 6 · 14 | 0.009 · 4 · 21 | 0.012 · 5 · 21 | 0.009 · 5 · 19 |
| tinyclip q4f16 webgpu | pixels prepared by Node | 0.000 · 1 · 2 | 0.001 · 1 · 2 | 0.001 · 1 · 4 | 0.001 · 1 · 2 |
| tinyclip q4f16 webgpu | image decoded by the browser | 0.016 · 5 · 14 | 0.012 · 3 · 12 | 0.010 · 3 · 16 | 0.011 · 5 · 19 |
| tinyclip q4f16 wasm | pixels prepared by Node | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 |
| tinyclip q4f16 wasm | image decoded by the browser | 0.017 · 6 · 15 | 0.012 · 3 · 12 | 0.010 · 3 · 17 | 0.011 · 5 · 19 |

### WebGPU against WASM, same model and precision (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclip q8 | 0.004 · 1 · 8 | 0.005 · 2 · 5 | 0.002 · 2 · 7 | 0.003 · 4 · 13 |
| tinyclip fp16 | 0.001 · 2 · 3 | 0.001 · 1 · 4 | 0.001 · 1 · 2 | 0.001 · 0 · 0 |
| tinyclip q4f16 | 0.001 · 1 · 10 | 0.000 · 0 · 0 | 0.000 · 1 · 2 | 0.001 · 1 · 4 |

## Runtime build: asyncify

Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36; adapter apple metal-3; cross-origin isolated: true; 2026-12-11T20:30:44.320Z.

### Weight and time

| candidate | MB received | load (ms) | inference per image (ms) | decode + prepare + inference (ms) |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 webgpu | 17.9 | 6313 | 520 | 375 |
| tinyclipVision q8 wasm | 9.0 | 141 | 30 | 50 |

### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 webgpu | 0.78 | 0.67 | 0.29 | 0.53 |
| tinyclipVision q8 wasm | 0.77 | 0.66 | 0.27 | 0.55 |

### Rank agreement with the same model at fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 webgpu | 0.96 | 0.99 | 0.97 | 0.91 |
| tinyclipVision q8 wasm | 0.95 | 0.99 | 0.97 | 0.94 |

### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26

| candidate | path | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- | --- |
| tinyclipVision q8 webgpu | pixels prepared by Node | 0.003 · 2 · 17 | 0.002 · 1 · 4 | 0.003 · 3 · 12 | 0.004 · 3 · 12 |
| tinyclipVision q8 webgpu | image decoded by the browser | 0.013 · 6 · 17 | 0.007 · 2 · 10 | 0.010 · 5 · 19 | 0.011 · 5 · 23 |
| tinyclipVision q8 wasm | pixels prepared by Node | 0.004 · 3 · 10 | 0.003 · 2 · 10 | 0.002 · 2 · 13 | 0.004 · 2 · 11 |
| tinyclipVision q8 wasm | image decoded by the browser | 0.014 · 6 · 17 | 0.007 · 4 · 10 | 0.010 · 4 · 17 | 0.010 · 6 · 21 |

### WebGPU against WASM, same model and precision (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 | 0.004 · 1 · 8 | 0.005 · 2 · 5 | 0.002 · 2 · 7 | 0.003 · 4 · 13 |

## Runtime build: asyncify

Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36; adapter apple metal-3; cross-origin isolated: true; 2026-12-11T19:51:30.613Z.

### Weight and time

| candidate | MB received | load (ms) | inference per image (ms) | decode + prepare + inference (ms) |
| --- | --- | --- | --- | --- |
| siglip q8 webgpu | 99.5 | 630 | 343 | 363 |
| siglip q8 wasm | 99.5 | 286 | 244 | 257 |
| siglip q4f16 webgpu | 109.3 | 393 | 43 | 62 |
| siglip q4f16 wasm | 54.6 | 361 | 291 | 314 |
| siglip2 q8 webgpu | 94.6 | 604 | 390 | 377 |
| siglip2 q8 wasm | 94.6 | 277 | 244 | 262 |
| siglip2 q4f16 webgpu | 109.3 | 367 | 43 | 62 |
| siglip2 q4f16 wasm | 54.6 | 343 | 282 | 301 |

### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| siglip q8 webgpu | 0.96 | 0.95 | 0.95 | 0.97 |
| siglip q8 wasm | 0.96 | 0.96 | 0.95 | 0.97 |
| siglip q4f16 webgpu | 0.96 | 0.97 | 0.90 | 0.97 |
| siglip q4f16 wasm | 0.96 | 0.97 | 0.91 | 0.97 |
| siglip2 q8 webgpu | 0.82 | 0.80 | 0.46 | 0.78 |
| siglip2 q8 wasm | 0.76 | 0.81 | 0.44 | 0.77 |
| siglip2 q4f16 webgpu | 0.75 | 0.83 | 0.50 | 0.64 |
| siglip2 q4f16 wasm | 0.85 | 0.81 | 0.50 | 0.81 |

### Rank agreement with the same model at fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| siglip q8 webgpu | 0.96 | 0.95 | 0.95 | 0.97 |
| siglip q8 wasm | 0.96 | 0.96 | 0.95 | 0.97 |
| siglip q4f16 webgpu | 0.96 | 0.97 | 0.90 | 0.97 |
| siglip q4f16 wasm | 0.96 | 0.97 | 0.91 | 0.97 |
| siglip2 q8 webgpu | 0.89 | 0.97 | 0.82 | 0.80 |
| siglip2 q8 wasm | 0.88 | 0.97 | 0.84 | 0.81 |
| siglip2 q4f16 webgpu | 0.88 | 0.94 | 0.84 | 0.71 |
| siglip2 q4f16 wasm | 0.93 | 0.98 | 0.91 | 0.90 |

### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26

| candidate | path | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- | --- |
| siglip q8 webgpu | pixels prepared by Node | 0.005 · 2 · 14 | 0.003 · 1 · 10 | 0.002 · 1 · 8 | 0.003 · 1 · 8 |
| siglip q8 webgpu | image decoded by the browser | 0.010 · 6 · 19 | 0.009 · 4 · 22 | 0.014 · 4 · 14 | 0.009 · 3 · 14 |
| siglip q8 wasm | pixels prepared by Node | 0.004 · 2 · 7 | 0.004 · 2 · 10 | 0.003 · 3 · 9 | 0.004 · 1 · 8 |
| siglip q8 wasm | image decoded by the browser | 0.008 · 4 · 18 | 0.009 · 4 · 20 | 0.013 · 4 · 14 | 0.009 · 3 · 16 |
| siglip q4f16 webgpu | pixels prepared by Node | 0.001 · 0 · 0 | 0.000 · 0 · 0 | 0.001 · 1 · 2 | 0.001 · 0 · 0 |
| siglip q4f16 webgpu | image decoded by the browser | 0.012 · 6 · 18 | 0.009 · 3 · 18 | 0.007 · 6 · 19 | 0.011 · 5 · 15 |
| siglip q4f16 wasm | pixels prepared by Node | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 |
| siglip q4f16 wasm | image decoded by the browser | 0.012 · 6 · 18 | 0.009 · 3 · 19 | 0.007 · 6 · 18 | 0.011 · 5 · 15 |
| siglip2 q8 webgpu | pixels prepared by Node | 0.005 · 2 · 9 | 0.003 · 4 · 16 | 0.004 · 4 · 17 | 0.007 · 3 · 13 |
| siglip2 q8 webgpu | image decoded by the browser | 0.007 · 3 · 13 | 0.008 · 6 · 15 | 0.007 · 6 · 22 | 0.008 · 4 · 22 |
| siglip2 q8 wasm | pixels prepared by Node | 0.005 · 3 · 9 | 0.004 · 4 · 13 | 0.004 · 4 · 20 | 0.006 · 2 · 14 |
| siglip2 q8 wasm | image decoded by the browser | 0.012 · 2 · 19 | 0.008 · 7 · 19 | 0.005 · 6 · 18 | 0.008 · 4 · 20 |
| siglip2 q4f16 webgpu | pixels prepared by Node | 0.022 · 9 · 20 | 0.016 · 6 · 21 | 0.021 · 5 · 21 | 0.034 · 9 · 24 |
| siglip2 q4f16 webgpu | image decoded by the browser | 0.022 · 10 · 20 | 0.018 · 6 · 23 | 0.021 · 8 · 21 | 0.037 · 11 · 23 |
| siglip2 q4f16 wasm | pixels prepared by Node | 0.000 · 1 · 2 | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 1 · 2 |
| siglip2 q4f16 wasm | image decoded by the browser | 0.007 · 4 · 20 | 0.006 · 2 · 11 | 0.007 · 3 · 18 | 0.008 · 4 · 18 |

### WebGPU against WASM, same model and precision (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| siglip q8 | 0.005 · 4 · 8 | 0.004 · 3 · 11 | 0.002 · 3 · 6 | 0.005 · 1 · 6 |
| siglip q4f16 | 0.001 · 0 · 0 | 0.001 · 1 · 2 | 0.000 · 2 · 3 | 0.001 · 0 · 0 |
| siglip2 q8 | 0.004 · 4 · 18 | 0.003 · 3 · 13 | 0.003 · 3 · 16 | 0.004 · 2 · 12 |
| siglip2 q4f16 | 0.023 · 9 · 23 | 0.021 · 5 · 21 | 0.021 · 7 · 22 | 0.031 · 9 · 25 |

## Runtime build: jspi

Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36; adapter apple metal-3; cross-origin isolated: true; 2026-12-11T19:57:17.124Z.

### Weight and time

| candidate | MB received | load (ms) | inference per image (ms) | decode + prepare + inference (ms) |
| --- | --- | --- | --- | --- |
| siglip q8 webgpu | 99.5 | 667 | 375 | 460 |
| siglip q8 wasm | 99.5 | 263 | 255 | 273 |
| siglip q4f16 webgpu | 109.3 | 274 | 43 | 62 |
| siglip q4f16 wasm | 54.6 | 244 | 303 | 304 |
| siglip2 q8 webgpu | 94.6 | 409 | 330 | 341 |
| siglip2 q8 wasm | 94.6 | 194 | 241 | 261 |
| siglip2 q4f16 webgpu | 109.3 | 283 | 45 | 67 |
| siglip2 q4f16 wasm | 54.6 | 218 | 291 | 336 |

### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| siglip q8 webgpu | 0.96 | 0.95 | 0.95 | 0.97 |
| siglip q8 wasm | 0.96 | 0.96 | 0.95 | 0.97 |
| siglip q4f16 webgpu | 0.96 | 0.97 | 0.90 | 0.97 |
| siglip q4f16 wasm | 0.96 | 0.97 | 0.91 | 0.97 |
| siglip2 q8 webgpu | 0.82 | 0.80 | 0.46 | 0.78 |
| siglip2 q8 wasm | 0.76 | 0.81 | 0.44 | 0.77 |
| siglip2 q4f16 webgpu | 0.75 | 0.83 | 0.50 | 0.64 |
| siglip2 q4f16 wasm | 0.85 | 0.81 | 0.50 | 0.81 |

### Rank agreement with the same model at fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| siglip q8 webgpu | 0.96 | 0.95 | 0.95 | 0.97 |
| siglip q8 wasm | 0.96 | 0.96 | 0.95 | 0.97 |
| siglip q4f16 webgpu | 0.96 | 0.97 | 0.90 | 0.97 |
| siglip q4f16 wasm | 0.96 | 0.97 | 0.91 | 0.97 |
| siglip2 q8 webgpu | 0.89 | 0.97 | 0.82 | 0.80 |
| siglip2 q8 wasm | 0.88 | 0.97 | 0.84 | 0.81 |
| siglip2 q4f16 webgpu | 0.88 | 0.94 | 0.84 | 0.71 |
| siglip2 q4f16 wasm | 0.93 | 0.98 | 0.91 | 0.90 |

### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26

| candidate | path | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- | --- |
| siglip q8 webgpu | pixels prepared by Node | 0.005 · 2 · 14 | 0.003 · 1 · 10 | 0.002 · 1 · 8 | 0.003 · 1 · 8 |
| siglip q8 webgpu | image decoded by the browser | 0.010 · 6 · 19 | 0.009 · 4 · 22 | 0.014 · 4 · 14 | 0.009 · 3 · 14 |
| siglip q8 wasm | pixels prepared by Node | 0.004 · 2 · 7 | 0.004 · 2 · 10 | 0.003 · 3 · 9 | 0.004 · 1 · 8 |
| siglip q8 wasm | image decoded by the browser | 0.008 · 4 · 18 | 0.009 · 4 · 20 | 0.013 · 4 · 14 | 0.009 · 3 · 16 |
| siglip q4f16 webgpu | pixels prepared by Node | 0.001 · 0 · 0 | 0.000 · 0 · 0 | 0.001 · 1 · 2 | 0.001 · 0 · 0 |
| siglip q4f16 webgpu | image decoded by the browser | 0.012 · 6 · 18 | 0.009 · 3 · 18 | 0.007 · 6 · 19 | 0.011 · 5 · 15 |
| siglip q4f16 wasm | pixels prepared by Node | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 |
| siglip q4f16 wasm | image decoded by the browser | 0.012 · 6 · 18 | 0.009 · 3 · 19 | 0.007 · 6 · 18 | 0.011 · 5 · 15 |
| siglip2 q8 webgpu | pixels prepared by Node | 0.005 · 2 · 9 | 0.003 · 4 · 16 | 0.004 · 4 · 17 | 0.007 · 3 · 13 |
| siglip2 q8 webgpu | image decoded by the browser | 0.007 · 3 · 13 | 0.008 · 6 · 15 | 0.007 · 6 · 22 | 0.008 · 4 · 22 |
| siglip2 q8 wasm | pixels prepared by Node | 0.005 · 3 · 9 | 0.004 · 4 · 13 | 0.004 · 4 · 20 | 0.006 · 2 · 14 |
| siglip2 q8 wasm | image decoded by the browser | 0.012 · 2 · 19 | 0.008 · 7 · 19 | 0.005 · 6 · 18 | 0.008 · 4 · 20 |
| siglip2 q4f16 webgpu | pixels prepared by Node | 0.022 · 9 · 20 | 0.016 · 6 · 21 | 0.021 · 5 · 21 | 0.034 · 9 · 24 |
| siglip2 q4f16 webgpu | image decoded by the browser | 0.022 · 10 · 20 | 0.018 · 6 · 23 | 0.021 · 8 · 21 | 0.037 · 11 · 23 |
| siglip2 q4f16 wasm | pixels prepared by Node | 0.000 · 1 · 2 | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 1 · 2 |
| siglip2 q4f16 wasm | image decoded by the browser | 0.007 · 4 · 20 | 0.006 · 2 · 11 | 0.007 · 3 · 18 | 0.008 · 4 · 18 |

### WebGPU against WASM, same model and precision (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| siglip q8 | 0.005 · 4 · 8 | 0.004 · 3 · 11 | 0.002 · 3 · 6 | 0.005 · 1 · 6 |
| siglip q4f16 | 0.001 · 0 · 0 | 0.001 · 1 · 2 | 0.000 · 2 · 3 | 0.001 · 0 · 0 |
| siglip2 q8 | 0.004 · 4 · 18 | 0.003 · 3 · 13 | 0.003 · 3 · 16 | 0.004 · 2 · 12 |
| siglip2 q4f16 | 0.023 · 9 · 23 | 0.021 · 5 · 21 | 0.021 · 7 · 22 | 0.031 · 9 · 25 |

## Runtime build: wasm

Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36; adapter apple metal-3; cross-origin isolated: true; 2026-12-11T20:35:58.060Z.

### Weight and time

| candidate | MB received | load (ms) | inference per image (ms) | decode + prepare + inference (ms) |
| --- | --- | --- | --- | --- |
| tinyclip q8 wasm | 24.3 | 151 | 30 | 50 |

### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclip q8 wasm | 0.77 | 0.66 | 0.27 | 0.55 |

### Rank agreement with the same model at fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclip q8 wasm | 0.95 | 0.99 | 0.97 | 0.94 |

### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26

| candidate | path | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- | --- |
| tinyclip q8 wasm | pixels prepared by Node | 0.004 · 3 · 10 | 0.003 · 2 · 10 | 0.002 · 2 · 13 | 0.004 · 2 · 11 |
| tinyclip q8 wasm | image decoded by the browser | 0.014 · 6 · 17 | 0.007 · 4 · 10 | 0.010 · 4 · 17 | 0.010 · 6 · 21 |

### WebGPU against WASM, same model and precision (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclip q8 | — | — | — | — |

## Runtime build: wasm

Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36; adapter apple metal-3; cross-origin isolated: true; 2026-12-11T20:35:52.054Z.

### Weight and time

| candidate | MB received | load (ms) | inference per image (ms) | decode + prepare + inference (ms) |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | 9.0 | 209 | 30 | 50 |

### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | 0.77 | 0.66 | 0.27 | 0.55 |

### Rank agreement with the same model at fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | 0.95 | 0.99 | 0.97 | 0.94 |

### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26

| candidate | path | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | pixels prepared by Node | 0.004 · 3 · 10 | 0.003 · 2 · 10 | 0.002 · 2 · 13 | 0.004 · 2 · 11 |
| tinyclipVision q8 wasm | image decoded by the browser | 0.014 · 6 · 17 | 0.007 · 4 · 10 | 0.010 · 4 · 17 | 0.010 · 6 · 21 |

### WebGPU against WASM, same model and precision (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 | — | — | — | — |

## Runtime build: wasm

Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36; adapter apple metal-3; cross-origin isolated: true; 2026-12-11T20:35:55.017Z.

### Weight and time

| candidate | MB received | load (ms) | inference per image (ms) | decode + prepare + inference (ms) |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | 9.0 | 104 | 29 | 49 |

### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | 0.77 | 0.66 | 0.27 | 0.55 |

### Rank agreement with the same model at fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | 0.95 | 0.99 | 0.97 | 0.94 |

### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26

| candidate | path | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | pixels prepared by Node | 0.004 · 3 · 10 | 0.003 · 2 · 10 | 0.002 · 2 · 13 | 0.004 · 2 · 11 |
| tinyclipVision q8 wasm | image decoded by the browser | 0.014 · 6 · 17 | 0.007 · 4 · 10 | 0.010 · 4 · 17 | 0.010 · 6 · 21 |

### WebGPU against WASM, same model and precision (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 | — | — | — | — |

## Runtime build: wasm

Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36; adapter apple metal-3; cross-origin isolated: true; 2026-12-11T20:18:01.730Z.

### Weight and time

| candidate | MB received | load (ms) | inference per image (ms) | decode + prepare + inference (ms) |
| --- | --- | --- | --- | --- |
| tinyclip q8 webgpu | failed: Error: no available backend found. ERR: [webgpu] backend not found. |  |  |  |
| tinyclip q8 wasm | 24.3 | 289 | 797 | 293 |
| tinyclip fp16 webgpu | failed: Error: no available backend found. ERR: [webgpu] backend not found. |  |  |  |
| tinyclip fp16 wasm | 47.2 | 270 | 31 | 52 |
| tinyclip q4f16 webgpu | failed: Error: no available backend found. ERR: [webgpu] backend not found. |  |  |  |
| tinyclip q4f16 wasm | 32.1 | 201 | 37 | 57 |

### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclip q8 wasm | 0.77 | 0.66 | 0.27 | 0.55 |
| tinyclip fp16 wasm | 0.79 | 0.68 | 0.25 | 0.51 |
| tinyclip q4f16 wasm | 0.76 | 0.72 | 0.30 | 0.49 |

### Rank agreement with the same model at fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclip q8 wasm | 0.95 | 0.99 | 0.97 | 0.94 |
| tinyclip fp16 wasm | 0.96 | 0.98 | 0.98 | 0.96 |
| tinyclip q4f16 wasm | 0.91 | 0.97 | 0.95 | 0.94 |

### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26

| candidate | path | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- | --- |
| tinyclip q8 wasm | pixels prepared by Node | 0.004 · 3 · 10 | 0.003 · 2 · 10 | 0.002 · 2 · 13 | 0.004 · 2 · 11 |
| tinyclip q8 wasm | image decoded by the browser | 0.014 · 6 · 17 | 0.007 · 4 · 10 | 0.010 · 4 · 17 | 0.010 · 6 · 21 |
| tinyclip fp16 wasm | pixels prepared by Node | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 |
| tinyclip fp16 wasm | image decoded by the browser | 0.017 · 6 · 14 | 0.009 · 4 · 21 | 0.012 · 5 · 21 | 0.009 · 5 · 19 |
| tinyclip q4f16 wasm | pixels prepared by Node | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 | 0.000 · 0 · 0 |
| tinyclip q4f16 wasm | image decoded by the browser | 0.017 · 6 · 15 | 0.012 · 3 · 12 | 0.010 · 3 · 17 | 0.011 · 5 · 19 |

### WebGPU against WASM, same model and precision (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclip q8 | — | — | — | — |
| tinyclip fp16 | — | — | — | — |
| tinyclip q4f16 | — | — | — | — |

## Runtime build: wasm

Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36; adapter apple metal-3; cross-origin isolated: true; 2026-12-11T20:31:24.901Z.

### Weight and time

| candidate | MB received | load (ms) | inference per image (ms) | decode + prepare + inference (ms) |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 webgpu | failed: Error: no available backend found. ERR: [webgpu] backend not found. |  |  |  |
| tinyclipVision q8 wasm | 9.0 | 216 | 611 | 486 |

### Rank agreement with SigLIP fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | 0.77 | 0.66 | 0.27 | 0.55 |

### Rank agreement with the same model at fp32 in Node (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | 0.95 | 0.99 | 0.97 | 0.94 |

### Gap with Node, same model and precision. Each cell: largest score difference · largest rank shift · images moved, of 26

| candidate | path | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- | --- |
| tinyclipVision q8 wasm | pixels prepared by Node | 0.004 · 3 · 10 | 0.003 · 2 · 10 | 0.002 · 2 · 13 | 0.004 · 2 · 11 |
| tinyclipVision q8 wasm | image decoded by the browser | 0.014 · 6 · 17 | 0.007 · 4 · 10 | 0.010 · 4 · 17 | 0.010 · 6 · 21 |

### WebGPU against WASM, same model and precision (images decoded by the browser)

| candidate | calmEnergetic | classicModern | structuredLoose | organicGeometric |
| --- | --- | --- | --- | --- |
| tinyclipVision q8 | — | — | — | — |

### Spread of the reference scores (SigLIP fp32, Node)

| axis | lowest | highest | smallest step between neighbours |
| --- | --- | --- | --- |
| calmEnergetic | -0.054 | 0.030 | 0.000 |
| classicModern | -0.040 | 0.038 | 0.000 |
| structuredLoose | -0.025 | 0.028 | 0.000 |
| organicGeometric | -0.034 | 0.062 | 0.000 |

# TinyCLIP ViT-8M/16, image encoder

This folder holds the image encoder of **TinyCLIP ViT-8M/16 Text-3M YFCC-15M**, by Kan Wu, Houwen Peng, Zhenghong Zhou, Bin Xiao, Mengchen Liu, Lu Yuan, Hong Xuan, Michael Valenzuela, Xi (Stephen) Chen, Xinggang Wang, Hongyang Chao and Han Hu (Microsoft), released under the MIT licence in `LICENSE`, copyright Microsoft Corporation.

- Paper: *TinyCLIP: CLIP Distillation via Affinity Mimicking and Weight Inheritance*, ICCV 2023.
- Code and weights: https://github.com/wkcn/TinyCLIP and https://huggingface.co/wkcn/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M
- ONNX export: https://huggingface.co/onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX, revision `9463a9c508a344c837ffefe9d724f3827bf2dc79`, file `onnx/model_quantized.onnx` (8-bit).

`onnx/vision_model_quantized.onnx` is that file with the text encoder removed by `scripts/model/cut-image-encoder.py`: the image encoder's nodes and weights are kept unchanged. `config.json` and `preprocessor_config.json` are copied from the same revision.

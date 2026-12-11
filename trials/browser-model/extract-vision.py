"""Throwaway trial, ticket #27. Cuts TinyCLIP's image encoder out of its combined file.

The published export holds both encoders in one ONNX graph. The visitor needs only the
path from the pixels to the image vector, so this keeps the nodes and weights that path
crosses and drops the rest: the text encoder and its word table. No weight is changed:
the kept ones are the same bytes, so the readings should not change either.

Run: .venv/bin/python extract-vision.py   (needs the `onnx` package, see REPORT.md)
"""
import os
import shutil

import onnx
from onnx.utils import extract_model

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(
    HERE, '..', 'axis-trial', '.cache', 'onnx-community', 'TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX',
    '9463a9c508a344c837ffefe9d724f3827bf2dc79',
)
# A model folder Transformers.js can load as an image encoder with projection.
TARGET = os.path.join(HERE, 'derived', 'tinyclip-vision')

os.makedirs(os.path.join(TARGET, 'onnx'), exist_ok=True)
for name in ('config.json', 'preprocessor_config.json'):
    shutil.copy(os.path.join(SOURCE, name), TARGET)

for precision, suffix in (('fp32', ''), ('q8', '_quantized')):
    source = os.path.join(SOURCE, 'onnx', f'model{suffix}.onnx')
    target = os.path.join(TARGET, 'onnx', f'vision_model{suffix}.onnx')
    extract_model(source, target, input_names=['pixel_values'], output_names=['image_embeds'])
    graph = onnx.load(target).graph
    print(
        f'{precision}: {os.path.getsize(source) / 1e6:.1f} MB -> {os.path.getsize(target) / 1e6:.1f} MB, '
        f'inputs {[i.name for i in graph.input]}, outputs {[o.name for o in graph.output]}, {len(graph.node)} nodes'
    )

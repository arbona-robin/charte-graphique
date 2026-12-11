"""Cuts TinyCLIP's image encoder out of its published combined file (ADR 0008).

The only published ONNX export of TinyCLIP ViT-8M/16 holds both encoders in one graph. The
visitor needs only the path from the pixels to the image vector, so this keeps the nodes and
weights that path crosses and drops the text encoder and its word table. No weight is changed,
re-exported or re-quantised: the kept ones are the same bytes. verify-image-encoder.mjs then
checks that the cut file reads every reference image exactly as the combined file does.

The combined file is downloaded once into .cache/ (which git ignores), at the pinned revision,
and refused if its SHA-256 is not the one pinned here. Changing the revision means computing
the calibration again (calibrate.mjs).

Run, from the repository:
  uv venv --python 3.12 scripts/model/.venv
  uv pip install --python scripts/model/.venv/bin/python -r scripts/model/requirements.txt
  scripts/model/.venv/bin/python scripts/model/cut-image-encoder.py
"""
import hashlib
import os
import shutil
import urllib.request

from onnx import load
from onnx.utils import extract_model

REPOSITORY = 'onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX'
REVISION = '9463a9c508a344c837ffefe9d724f3827bf2dc79'
# The combined q8 file at that revision, as the browser trial (#27) used it.
COMBINED = 'onnx/model_quantized.onnx'
COMBINED_SHA256 = '10921310ddef06557ec1598d1260470a0a4db53f70ffe0deb60b946dcad6d27a'
CONFIGURATION = ('config.json', 'preprocessor_config.json')

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CACHE = os.path.join(ROOT, '.cache', 'models', REPOSITORY, REVISION)
# A model folder Transformers.js can load as an image encoder with projection.
TARGET = os.path.join(ROOT, 'public', 'models', 'tinyclip-vision')
CUT = os.path.join(TARGET, 'onnx', 'vision_model_quantized.onnx')


def downloaded(name):
    """The file of the pinned revision, from the cache, downloaded first if missing."""
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        url = f'https://huggingface.co/{REPOSITORY}/resolve/{REVISION}/{name}'
        print(f'downloading {url}')
        urllib.request.urlretrieve(url, path + '.part')
        os.replace(path + '.part', path)
    return path


def sha256(path):
    digest = hashlib.sha256()
    with open(path, 'rb') as file:
        for block in iter(lambda: file.read(1 << 20), b''):
            digest.update(block)
    return digest.hexdigest()


combined = downloaded(COMBINED)
if sha256(combined) != COMBINED_SHA256:
    raise SystemExit(f'{combined} is not the pinned file: its SHA-256 differs')

os.makedirs(os.path.dirname(CUT), exist_ok=True)
for name in CONFIGURATION:
    shutil.copy(downloaded(name), TARGET)

extract_model(combined, CUT, input_names=['pixel_values'], output_names=['image_embeds'])
graph = load(CUT).graph
print(
    f'{os.path.getsize(combined) / 1e6:.1f} MB -> {os.path.getsize(CUT) / 1e6:.1f} MB, '
    f'inputs {[i.name for i in graph.input]}, outputs {[o.name for o in graph.output]}, {len(graph.node)} nodes, '
    f'SHA-256 {sha256(CUT)}'
)

"""Repack the official PROJ OSTN15 offsets for offline browser use (GDAL + NumPy)."""
import base64
import gzip
import hashlib
import sys
from pathlib import Path

import numpy as np
from osgeo import gdal

source = Path(sys.argv[1])
expected = "5d6ed64d2119952c4c559fa1fccbc594b6520fc3ec3ef2fc10be13202c4384fa"
if hashlib.sha256(source.read_bytes()).hexdigest() != expected:
    raise ValueError("Unexpected OSTN15 source grid. Check the upstream version.")
gdal.UseExceptions()
dataset = gdal.Open(str(source))
bands = [dataset.GetRasterBand(i).ReadAsArray() for i in (1, 2)]
# Row-wise delta and byte shuffling improve gzip compression without rounding.
words = np.stack(bands).astype("<f4").view("<u4")
deltas = np.diff(words, axis=2, prepend=np.zeros_like(words[:, :, :1]))
raw = deltas.view("u1").reshape(2, 1441, 661, 4).transpose(3, 0, 1, 2).tobytes()
encoded = base64.b64encode(gzip.compress(raw, compresslevel=9, mtime=0)).decode("ascii")
Path(__file__).with_name("ostn15-data.mjs").write_text(
    '// Derived from work by Ordnance Survey. See OSTN15-LICENSE.txt.\n'
    + 'export const offsets = "' + encoded + '";\n', encoding="ascii")

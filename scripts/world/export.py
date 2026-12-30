from pathlib import Path
import numpy as np, io, gzip, zlib, zipfile, nbtlib, sys

folder = Path.home() / "Minecraft-Backups/Beta-Unleashed"
archives = sorted(folder.glob("Beta-*.zip"))
historic = "--first" in sys.argv
source = archives[0 if historic else -1]
if not any(
    "verified " + str(source) in line
    for line in (folder / "backup.log").read_text(encoding="utf8").splitlines()
):
    raise RuntimeError("No successful backup verification found")
z = zipfile.ZipFile(source)


def parse(b):
    return nbtlib.File.parse(io.BytesIO(b))


d = parse(gzip.decompress(z.read("level.dat")))["Data"]


def chunks():
    for name in z.namelist():
        if not name.startswith("region/") or not name.endswith(".mcr"):
            continue
        b = z.read(name)
        for i in range(0, 4096, 4):
            a = int.from_bytes(b[i : i + 3], "big") * 4096
            if not a:
                continue
            n = int.from_bytes(b[a : a + 4], "big")
            c = parse(zlib.decompress(b[a + 5 : a + 4 + n], 47))["Level"]
            yield int(c["xPos"]) * 16, int(c["zPos"]) * 16, c


import json, hashlib
from PIL import Image

out = (
    Path(sys.argv[sys.argv.index("--out") + 1])
    if "--out" in sys.argv
    else Path(__file__).resolve().parents[2] / "public/world"
)
tiles = out / "tiles"
tiles.mkdir(exist_ok=True)
if z.testzip() is not None:
    raise ValueError("Invalid archive")
grid = {}
counts = np.zeros(256, np.int64)


def unpack(a):
    a = np.asarray(a).view("u1")
    return np.stack((a & 15, a >> 4), axis=-1).reshape(16, 16, 128)


for x, w, c in chunks():
    b = np.asarray(c["Blocks"]).view("u1").reshape(16, 16, 128)
    counts += np.bincount(b.ravel(), minlength=256)
    grid[x, w] = (
        b,
        unpack(c["SkyLight"]) + 16 * unpack(c["BlockLight"]),
        unpack(c["Data"]),
    )
assert len(grid) > 0
x0, w0 = np.min(list(grid), 0) // 64 * 64
X, W = np.max(list(grid), 0) // 64 * 64 + 64
top = np.zeros((X - x0, W - w0, 2), "u1")
thin = [6, 27, 31, 32, 37, 38, 39, 40, 50, 59, 63, 65, 66, 68, 76, 77, 78, 83]
solid = np.ones(256, bool)
solid[[0] + thin] = False
for (x, w), (b, l, m) in grid.items():
    h = 127 - solid[b[:, :, ::-1]].argmax(2)
    t = np.take_along_axis(b, h[:, :, None], 2)[:, :, 0]
    top[x - x0 : x - x0 + 16, w - w0 : w - w0 + 16] = np.stack(
        [h + 1, np.where(np.any(b == 78, 2), 78, t)], 2
    )
palette = np.zeros((256, 3), "u1") + 130
for k, v in {
    "2": "83b650",
    "3": "946644",
    "4": "767574",
    "5": "c39c61",
    "8": "438cdc",
    "9": "387dce",
    "10": "ff6600",
    "11": "ff6600",
    "12": "e6d7a1",
    "17": "705334",
    "18": "407b36",
    "20": "b9e2f4",
    "45": "b35541",
    "78": "effaff",
    "79": "85c4f4",
    "81": "388739",
    "85": "956437",
    "53": "b6834e",
}.items():
    palette[int(k)] = list(bytes.fromhex(v))
h = top[:, :, 0].astype("i2")


def preview(t, h):
    rgb = palette[t] * np.clip(1 + (h - np.roll(h, 1, 1))[:, :, None] * 0.09, 0.62, 1.2)
    return Image.fromarray(
        np.dstack((rgb, (t > 0) * 255)).astype("u1").transpose(1, 0, 2)
    )


im = preview(top[:, :, 1], h)
im.resize((im.width // 3, im.height // 3), Image.Resampling.NEAREST).save(
    out / ("early.png" if historic else "atlas.png")
)
shadow = np.zeros_like(h)
for i in range(1, 25):
    shadow = np.maximum(shadow, np.roll(h, (i, i // 2), (0, 1)) - int(i * 0.85) - h)
manifest = {}
see = ~solid
see[[18, 20, 64, 85, 96]] = True
for x, w in sorted(set((x // 64 * 64, w // 64 * 64) for x, w in grid)):
    box = np.zeros((3, 66, 66, 130), "u1")
    for i in range(-16, 80, 16):
        for j in range(-16, 80, 16):
            if (x + i, w + j) in grid:
                a = max(0, i + 1)
                b = max(0, j + 1)
                u = min(66, i + 17)
                v = min(66, j + 17)
                for r, arr in enumerate(grid[x + i, w + j]):
                    box[r, a:u, b:v, 1:-1] = arr[
                        a - i - 1 : u - i - 1, b - j - 1 : v - j - 1
                    ]
    block, light, data = box
    B = block[1:-1, 1:-1, 1:-1]
    # Only blocks adjacent to light, or at the surface, can contribute.
    lit = light > 0
    near = (
        lit[2:, 1:-1, 1:-1]
        | lit[:-2, 1:-1, 1:-1]
        | lit[1:-1, 2:, 1:-1]
        | lit[1:-1, :-2, 1:-1]
        | lit[1:-1, 1:-1, 2:]
        | lit[1:-1, 1:-1, :-2]
    )
    near |= np.arange(128) >= h[x - x0 : x - x0 + 64, w - w0 : w - w0 + 64, None] - 1
    I, J, K = np.nonzero(near & (B != 0))
    ids = B[I, J, K]
    mask = np.zeros_like(ids)
    sky = mask.copy()
    fire = mask.copy()
    for n, (a, b, c) in enumerate(
        [(0, 0, 1), (1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, -1)]
    ):
        idx = (I + 1 + a, J + 1 + b, K + 1 + c)
        other = block[idx]
        l = light[idx]
        visible = (
            see[other]
            & (ids != other)
            & ((l > 0) | (K >= h[x - x0 + I, w - w0 + J] - 1))
        )
        mask |= visible.astype("u1") << n
        sky = np.maximum(sky, (l & 15) * visible)
        fire = np.maximum(fire, (l >> 4) * visible)
    keep = mask > 0
    shade = np.clip(
        shadow[x - x0 + I, w - w0 + J] + h[x - x0 + I, w - w0 + J] - 1 - K, 0, 5
    )
    sky = np.maximum(0, sky - shade)
    raw = np.array(
        [I, J, K, ids, mask, sky + 16 * fire, data[I + 1, J + 1, K + 1]], "u1"
    )[:, keep].tobytes()
    blob = gzip.compress(raw, 5, mtime=0)
    key = hashlib.sha256(blob).hexdigest()[:16]
    (tiles / (key + ".bin")).write_bytes(blob)
    manifest[f"{x},{w}"] = key
peak = np.unravel_index(h.argmax(), h.shape)
meta = dict(
    snapshot=source.stem[5:24],
    date=Path(z.filename).name[5:21],
    days=int(d["Time"]) // 24000,
    chunks=len(grid),
    counts=counts.tolist(),
    bounds=list(map(int, [x0, w0, X, W])),
    peak=list(map(int, [peak[0] + x0, peak[1] + w0, h.max()])),
    tiles=manifest,
)
prefix = "first" if historic else "world"
(out / (prefix + ".json")).write_text(json.dumps(meta))
print(len(manifest), meta["peak"])

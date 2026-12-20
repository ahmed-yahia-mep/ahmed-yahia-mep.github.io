"""Keep the previous builds' hashed files in the new deployment.

GitHub Pages serves every file with `Cache-Control: max-age=600`, so for up to ten minutes a
visitor's browser can keep showing the page it already has while the deploy replaces the files that
page asks for. When those hashed files are gone the page renders with no CSS at all.

This runs in the deploy workflow after `npm run build`, before the artifact is uploaded. It copies
the files the live page still references, plus the files of the last couple of builds, into `dist`,
so an older index.html keeps finding its CSS, JS and images until the browser picks up the new page.
`dist/assets/_kept.json` records which files belong to which build, so the chain survives deploys.
"""

import json
import os
import pathlib
import re
import subprocess

BASE = os.environ.get("BASE", "https://ahmed-yahia-mep.github.io")
KEEP_GENERATIONS = 3
MANIFEST = "_kept.json"

dist = pathlib.Path("dist")
assets = dist / "assets"
if not assets.is_dir():
    raise SystemExit("no dist/assets to work with")

own = sorted(
    "/" + str(path.relative_to(dist))
    for path in assets.rglob("*")
    if path.is_file() and path.name != MANIFEST
)

live_html = os.environ.get("LIVE_HTML", "")
referenced = sorted(set(re.findall(r"/assets/[A-Za-z0-9._-]+", live_html)))

try:
    kept = json.loads(os.environ.get("LIVE_KEPT") or "{}")
except json.JSONDecodeError:
    kept = {}
older = [gen for gen in kept.get("generations", []) if isinstance(gen, list)]

wanted = []
for path in referenced + [path for generation in older for path in generation]:
    if path not in wanted:
        wanted.append(path)

carried = 0
for path in wanted:
    target = dist / path.lstrip("/")
    if target.exists():
        continue
    target.parent.mkdir(parents=True, exist_ok=True)
    result = subprocess.run(
        ["curl", "-fsS", "--retry", "3", BASE + path, "-o", str(target)],
        check=False,
    )
    if result.returncode == 0:
        carried += 1
        print(f"kept {path}")
    else:
        print(f"could not fetch {path}")
        target.unlink(missing_ok=True)

manifest = {"generations": [own] + older[: KEEP_GENERATIONS - 1]}
(assets / MANIFEST).write_text(json.dumps(manifest, separators=(",", ":")))
print(f"{len(own)} files in this build, {carried} kept from earlier builds")

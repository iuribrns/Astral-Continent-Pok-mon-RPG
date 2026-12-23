"""Valida as referências de imagem contra o checkout de PokéAPI/sprites."""
from pathlib import Path
import json
import sys
import subprocess
from PIL import Image

source = Path(sys.argv[1])
db = json.loads(Path("public/data/catalog.json").read_text())
rev = subprocess.check_output(["git", "-C", str(source), "rev-parse", "HEAD"], text=True)
assert rev.strip() == db["art"]
count = {}
for species in db["dex"].values():
    assert all(species["forms"][0][k] for k in ("art", "shiny"))
    for form in species["forms"]:
        for k in ("art", "shiny"):
            path = form.get(k)
            if not path:
                continue
            with Image.open(source / "sprites" / path) as img:
                assert img.width > 0 and img.height > 0
                img.verify()
            count[k] = count.get(k, 0) + 1
for item in db["items"].values():
    with Image.open(source / "sprites" / item["icon"]) as img:
        img.verify()
    count["itens"] = count.get("itens", 0) + 1
print(count)

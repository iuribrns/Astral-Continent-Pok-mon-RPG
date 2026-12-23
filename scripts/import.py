"""python3 scripts/import.py <checkout pokeapi> <checkout sprites>"""

import csv, json, re, sys, subprocess, collections, pathlib, unicodedata
from PIL import Image

P = pathlib.Path
poke, sprites = map(P, sys.argv[1:3])
REV = "b5b860c21d16c158c53cf5a26bc576fac17ea1e9"
ART = "d7b009d97244ac1454f6ef44ed808ad5b9f8edab"


def check(repo, rev):
    assert (
        subprocess.check_output(
            ["git", "-C", str(repo), "rev-parse", "HEAD"], text=True
        ).strip()
        == rev
    )


check(poke, REV)
data = P("public/data")
data.mkdir(exist_ok=True, parents=True)
(data / "POKEAPI-LICENSE.md").write_bytes((poke / "LICENSE.md").read_bytes())


def write(key, obj):
    (data / (key + ".json")).write_text(
        json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    )


def rows(name):
    with (poke / "data/v2/csv" / (name + ".csv")).open(
        encoding="utf8", newline=""
    ) as f:
        for r in csv.DictReader(f):
            yield {
                k: (
                    int(v)
                    if v
                    and re.fullmatch("-?[0-9]+", v)
                    and k not in ("identifier", "name", "form_identifier", "form_name")
                    else v
                )
                for k, v in r.items()
            }


def idx(name):
    return {x["id"]: x for x in rows(name)}


def names(name):
    return {x["id"]: x["identifier"] for x in rows(name)}


def english(name, key, lang=9):
    return {x[key]: x for x in rows(name) if x["local_language_id"] == lang}


def clean(v):
    return " ".join(re.sub(r"\[([^]]*)\]\{[^}]*\}", r"\1", v or "").split())


def pretty(s):
    return s.replace("-", " ").title()


def slug(s):
    return re.sub("[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()))


def group():
    return collections.defaultdict(list)


def flavors(table, key, version="version_group_id"):
    out = collections.defaultdict(dict)
    for r in rows(table + "_flavor_text"):
        if r["language_id"] == 9:
            out[r[key]][r[version]] = clean(r["flavor_text"])
    return out


def chunks(name, table, size):
    batches = collections.defaultdict(dict)
    for id_, v in table.items():
        batches[id_ // size][id_] = v
    for k, d in batches.items():
        write(name + str(k), d)


sd = json.loads(subprocess.check_output(["node", "scripts/showdown.mjs"]))
species = idx("pokemon_species")
pokemon = idx("pokemon")
assert sorted(species) == list(range(1, 1026))
types = group()
stats = group()
effort = group()
abilities = group()
eggs = group()
held = group()
flags = group()
forms = group()
ft = group()
conditions = group()
past = group()
for r in rows("pokemon_types"):
    types[r["pokemon_id"]].append(r["type_id"])
for r in rows("pokemon_form_types"):
    ft[r["pokemon_form_id"]].append(r["type_id"])
for r in rows("pokemon_form_conditions"):
    conditions[r["pokemon_form_id"]].append(r)
for r in rows("pokemon_stats"):
    stats[r["pokemon_id"]].append(r["base_stat"])
    effort[r["pokemon_id"]].append(r["effort"])
for r in rows("pokemon_stats_past"):
    if r["stat_id"] <= 6:
        past[r["pokemon_id"]].append(
            [r["generation_id"], r["stat_id"] - 1, r["base_stat"]]
        )
for r in rows("pokemon_abilities"):
    abilities[r["pokemon_id"]].append([r["ability_id"], r["is_hidden"]])
for r in rows("pokemon_egg_groups"):
    eggs[r["species_id"]].append(r["egg_group_id"])
for r in rows("pokemon_items"):
    held[r["pokemon_id"]].append([r["version_id"], r["item_id"], r["rarity"]])
for r in rows("item_flag_map"):
    flags[r["item_id"]].append(r["item_flag_id"])
sn = english("pokemon_species_names", "pokemon_species_id")
fn = english("pokemon_form_names", "pokemon_form_id")
locations = names("locations")
areas = idx("location_areas")
enc = collections.defaultdict(set)
for r in rows("encounters"):
    enc[r["pokemon_id"]].add(
        (r["version_id"], areas[r["location_area_id"]]["location_id"])
    )
evos = group()
for r in rows("pokemon_evolution"):
    evos[r["evolved_species_id"]].append(
        {
            k: v
            for k, v in r.items()
            if v != ""
            and (v != 0 or k == "relative_physical_stats")
            and k not in ["id", "evolved_species_id", "is_default"]
        }
    )
diff = []
manifest = []
missing = []
bad = []


def verify(folder, n):
    file = sprites / "sprites" / folder / (str(n) + ".png")
    if not file.exists():
        return False
    try:
        with Image.open(file) as img:
            img.load()
            assert img.format == "PNG" and min(img.size) >= 64 and img.getbbox()
            return img.size
    except Exception:
        bad.append(file.name)
        return False


check(sprites, ART)
for f in rows("pokemon_forms"):
    i = f["id"]
    pid = f["pokemon_id"]
    pk = pokemon[pid]
    s = pk["species_id"]
    sdform = sd["mons"].get(slug(pk["identifier"]), {})
    if sdform.get("num") != s:
        sdform = {}
    if sdform.get("stats") and sdform["stats"] != stats[pid]:
        diff.append([pid, stats[pid], sdform["stats"]])
    default = bool(pk["is_default"] and f["is_default"])
    form = dict(
        id=i,
        pid=pid,
        sid=s,
        slug=f["identifier"],
        name=fn.get(i, {}).get("pokemon_name")
        or (sn[s]["name"] if default else pretty(f["identifier"])),
        types=ft.get(i) or types[pid],
        stats=stats[pid],
        ev=effort[pid],
        past=past[pid],
        abilities=abilities[pid],
        height=pk["height"],
        weight=pk["weight"],
        xp=pk["base_experience"],
        battle=f["is_battle_only"],
        mega=f["is_mega"],
        req=conditions[i],
        **{k: v for k, v in sdform.items() if k not in ("num", "stats")},
    )
    for key, variant in [("art", ""), ("shiny", "shiny/")]:
        path = None
        size = None
        for source in ["official-artwork", "home"]:
            if not f["is_default"] and not (
                source == "home" and f["form_identifier"] == "female"
            ):
                continue
            folder = (
                "pokemon/other/"
                + source
                + "/"
                + variant
                + ("female/" if not f["is_default"] else "")
            )
            size = verify(folder, pid)
            if size:
                path = folder + str(pid) + ".png"
                break
        if path:
            form[key] = path
        else:
            missing.append([s, i, key])
        manifest.append(
            dict(
                species=s,
                form=i,
                variety=pid,
                variant=key,
                default=default,
                path=path,
                size=size,
                source=source if path else None,
                verified=bool(path),
            )
        )
    if default:
        forms[s].insert(0, form)
    else:
        forms[s].append(form)
for s in species:
    assert (
        forms[s]
        and pokemon[forms[s][0]["pid"]]["is_default"]
        and len(forms[s][0]["stats"]) == 6
    )
print("Formas", len(manifest) // 2, flush=True)
flav = flavors("pokemon_species", "species_id", "version_id")
dex = {}
details = {}
for i, s in species.items():
    dex[i] = dict(
        id=i,
        name=sn[i]["name"],
        slug=s["identifier"],
        gen=s["generation_id"],
        chain=s["evolution_chain_id"],
        prev=s["evolves_from_species_id"],
        baby=s["is_baby"],
        legend=s["is_legendary"],
        myth=s["is_mythical"],
        forms=forms[i],
        evo=evos[i],
    )
    details[i] = dict(
        genus=sn[i]["genus"],
        flavor=flav[i],
        habitat=s["habitat_id"],
        gender=s["gender_rate"],
        rate=s["capture_rate"],
        friend=s["base_happiness"],
        hatch=s["hatch_counter"],
        growth=s["growth_rate_id"],
        eggs=eggs[i],
        held={f["pid"]: held[f["pid"]] for f in forms[i]},
        places={f["pid"]: sorted(enc[f["pid"]]) for f in forms[i]},
    )
chunks("species", details, 25)
machine = {}
machineitems = group()
for r in rows("machines"):
    machine[(r["move_id"], r["version_group_id"])] = r["item_id"]
    machineitems[r["item_id"]].append([r["version_group_id"], r["move_id"]])
learn = group()
compat = collections.defaultdict(set)
with (poke / "data/v2/csv/pokemon_moves.csv").open() as stream:
    it = csv.reader(stream)
    next(it)
    for row in it:
        p, v, m, h, l = map(int, row[:5])
        learn[p].append([v, m, h, l, machine.get((m, v), 0) if h == 4 else 0])
        compat[m].add(p)
no_learnsets = sorted(set(pokemon) - set(learn))
chunks("learn", {i: learn.get(i, []) for i in pokemon}, 12)
mf = group()
for r in rows("move_flag_map"):
    mf[r["move_id"]].append(r["move_flag_id"])
prices = group()
changes = group()
ability_changes = group()
ability_history = english("ability_changelog_prose", "ability_changelog_id")
for r in rows("ability_changelog"):
    text = ability_history.get(r["id"], {}).get("effect")
    if text:
        ability_changes[r["ability_id"]].append(
            [r["changed_in_version_group_id"], clean(text)]
        )
for r in rows("move_changelog"):
    changes[r["move_id"]].append(
        [
            r["changed_in_version_group_id"],
            {
                k: v
                for k, v in r.items()
                if v != "" and k not in ["move_id", "changed_in_version_group_id"]
            },
        ]
    )
for r in rows("item_prices"):
    if r["purchase_price"] != "" or r["sell_price"] != "":
        prices[r["item_id"]].append(
            [
                r["version_group_id"],
                r["currency_id"],
                r["purchase_price"],
                r["sell_price"],
            ]
        )
moves = {}
ab = {}
items = {}
missingtext = {}
for key, target, source in [
    ("move", moves, "moves"),
    ("ability", ab, "abilities"),
    ("item", items, "items"),
]:
    names_en = english(key + "_names", key + "_id")
    prose = (
        english("move_effect_prose", "move_effect_id")
        if key == "move"
        else english(key + "_prose", key + "_id")
    )
    texts = flavors(key, key + "_id")
    desc = {}
    missingtext[key] = []
    for r in rows(source):
        i = r["id"]
        sl = r["identifier"]
        e = prose.get(r.get("effect_id", i), {})
        summary = clean(e.get("short_effect", ""))
        effect = clean(e.get("effect", ""))
        n = names_en.get(i, {}).get("name") or pretty(sl)
        x = target[i] = dict(id=i, name=n, slug=sl)
        sdmove = sd["moves"].get(str(i), {}) if key == "move" else {}
        if not (summary or effect or texts[i] or sdmove):
            missingtext[key].append(i)
        d = desc[i] = dict(
            flavor=texts[i], summary=summary or sdmove.get("effect"), effect=effect
        )
        if key == "move":
            x.update(
                type=r["type_id"],
                gen=r["generation_id"],
                power=r["power"],
                pp=r["pp"],
                acc=r["accuracy"],
                cat=r["damage_class_id"],
                priority=r["priority"],
                target=r["target_id"],
                chance=r["effect_chance"],
                contact=1 in mf[i] or sdmove.get("contact", False),
                z=sdmove.get("z"),
                max=sdmove.get("max"),
            )
            d.update(compatible=sorted(compat[i]), changes=changes[i], flags=mf[i])
        elif key == "ability":
            d.update(changes=ability_changes[i])
            x.update(
                gen=r["generation_id"],
                summary=summary
                or list(texts[i].values())[-1:]
                and list(texts[i].values())[-1]
                or "",
            )
        else:
            cat = r["category_id"]
            icon = "items/" + sl + ".png"
            x.update(
                category=cat,
                price=r["cost"],
                flags=flags[i],
                icon=icon if (sprites / "sprites" / icon).exists() else "",
                z=sd["z"].get(slug(n)),
            )
            d.update(machines=machineitems[i], prices=prices[i])
    chunks(key, desc, 60)
write("compat", {m: sorted(v) for m, v in compat.items()})
write(
    "manifest",
    dict(
        origin="https://raw.githubusercontent.com/PokeAPI/sprites/" + ART + "/sprites/",
        revision=ART,
        credit="Pokémon © Nintendo / Creatures Inc. / GAME FREAK inc. · PokéAPI/sprites",
        entries=manifest,
    ),
)
chart = {
    str(r["damage_type_id"]) + "-" + str(r["target_type_id"]): r["damage_factor"] / 100
    for r in rows("type_efficacy")
}
write(
    "catalog",
    dict(
        currencies=names("currencies"),
        moveFlags=names("move_flags"),
        dex=dex,
        moves=moves,
        abilities=ab,
        items=items,
        chart=chart,
        art=ART,
        versions=names("versions"),
        groups=names("version_groups"),
        generations={r["id"]: r["generation_id"] for r in rows("version_groups")},
        regions=names("regions"),
        cats=idx("item_categories"),
        locations=locations,
        habitats=names("pokemon_habitats"),
        eggs=names("egg_groups"),
        growth=names("growth_rates"),
        experience={g: [0]+[r["experience"] for r in rows("experience") if r["growth_rate_id"]==g] for g in range(1,7)},
        methods=names("pokemon_move_methods"),
        triggers=names("evolution_triggers"),
        targets=names("move_targets"),
        natures=idx("natures"),
        flags=names("item_flags"),
    ),
)
count = lambda default, variant: sum(
    m["default"] == default and m["variant"] == variant and m["verified"]
    for m in manifest
)
summary = {
    "Espécies": len(dex),
    "Variedades": len(pokemon),
    "Formas totais": len(manifest) // 2,
    "Artes padrão verificadas": count(True, "art"),
    "Shiny padrão": count(True, "shiny"),
    "Artes adicionais": count(False, "art"),
    "Shiny adicionais": count(False, "shiny"),
    "Golpes": len(moves),
    "Aprendizados": sum(map(len, learn.values())),
    "Itens": len(items),
    "Ícones de itens": sum(bool(x["icon"]) for x in items.values()),
    "Habilidades": len(ab),
    "Imagens inválidas": len(bad),
    "Variantes sem arte": len(missing),
    "Variedades sem aprendizado próprio": len(no_learnsets),
    "Divergências de atributos": len(diff),
}
notes = [
    "Textos de referência em inglês. Cobertura pt-BR insuficiente para tradução integral.",
    "PokéAPI é a base. Divergências com Showdown preservam os valores da PokéAPI. Formas cosméticas sem arte própria não reutilizam outra imagem.",
    "Regras de batalha, efeitos condicionais, requisitos complexos e mecânicas sem correspondência precisam de conferência do mestre. Ausência de registro não prova incompatibilidade.",
]
for m in manifest:
    assert m["species"] in dex
for m, pids in compat.items():
    if pids:
        assert m in moves and all(p in pokemon for p in pids)
assert all(x[0] in ab for k in abilities.values() for x in k)
assert all(v["chain"] for v in dex.values())
assert {f["pid"] for a in forms.values() for f in a} == set(pokemon)
assert all(len(f["stats"]) == 6 and f["types"] for a in forms.values() for f in a)
write(
    "report",
    dict(
        summary=summary,
        pokeapi=REV,
        sprites=ART,
        missingSpecies=sorted(set(range(1, 1026)) - set(dex)),
        invalid=bad,
        missingArt=missing,
        differences=diff,
        missingText=missingtext,
        missingAbilities=[
            f["id"] for a in forms.values() for f in a if not f["abilities"]
        ],
        withoutShowdown=[
            p for p, v in pokemon.items() if slug(v["identifier"]) not in sd["mons"]
        ],
        notes=notes,
        missingLearnsets=no_learnsets,
        missingDescriptions=[s for s in species if not flav[s]],
    ),
)
(data / "report.md").write_text(
    "# Cobertura nacional\n\n"
    + "\n".join("- " + k + " — " + str(v) for k, v in summary.items())
    + "\n\n"
    + "\n\n".join(notes)
    + "\n\nPokéAPI "
    + REV
    + " · sprites "
    + ART
    + " · Showdown via @pkmn/dex (package-lock.json). Consulte report.json para IDs e manifest.json para imagens.\n"
)
print(summary)

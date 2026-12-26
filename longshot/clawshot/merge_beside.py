"""Let a seed run beside another mod that changes the same game tables (OoT Character Select).

    python seven_sages.py --sage impa --seed abc --out DIR ... --beside MOD      # a new seed, merged as it is made
    python seven_sages.py --merge-seed SEED --out DIR ... --beside MOD           # a seed you already have

Longshot merges the text archives and the size table of two mods by itself, but takes ActorInfo and GameDataList whole
from the mod that is lowest in its list, so the other mod loses its rows and flags. This writes both mods' changes into
the seed's copy of those two tables. The merged seed must then be the LOWER of the two in Longshot's list.

Three-way: a change is what differs from the game's own file, and two mods changing one value differently is an error,
never a silent winner. Runs inside Clawshot (seven_sages.py starts it), whose readers and writers it uses. The result
holds game data and the other mod's rows: keep it on your own computer.
"""

import argparse
import json
import sys
from pathlib import Path

from clawshot.formats import byml, rstb, sarc, zsdic
from clawshot.pack import PackError
from clawshot.pack.source import open_source
from clawshot.patch import gifts
from clawshot.patch.write import _entry_for

ACTOR_INFO = "RSDB/ActorInfo.Product.111.rstbl.byml.zs"
GAME_DATA_LIST = "GameData/GameDataList.Product.110.byml.zs"
TABLES = (ACTOR_INFO, GAME_DATA_LIST)
REPORT = "merged_beside.json"
ROW_KEYS = ("__RowId", "Hash")
# Save-layout sizes in GameDataList's MetaData: each mod's new flags add to them, so the increases are summed.
TOTALS = {
    "/MetaData/SaveDataOffsetPos/0",
    "/MetaData/SaveDataSize/0",
    "/MetaData/AllDataSaveOffset",
    "/MetaData/AllDataSaveSize",
}
MISSING = object()


class MergeError(ValueError):
    pass


def _same(a, b) -> bool:
    if a is MISSING or b is MISSING:
        return a is b
    return byml.same(a, b)


def _row_key(*lists) -> str | None:
    """The field that names each row of these lists, or None when they are not tables of uniquely named rows."""
    rows = [row for rows in lists for row in rows]
    for key in ROW_KEYS:
        if rows and all(isinstance(row, dict) and key in row for row in rows):
            if all(len({row[key] for row in one}) == len(one) for one in lists):
                return key
    return None


def merge(base, seed, other, path: str = ""):
    """``base`` with the changes of both; MISSING stands for an absent entry. Raises where they disagree."""
    if path in TOTALS:
        return type(base)(int(seed) + int(other) - int(base))
    if _same(other, base):
        return seed
    if _same(seed, base):
        return other
    # Two mods that each add as many flags have equal totals, which still have to be summed further down.
    if _same(seed, other) and not any(total.startswith(f"{path}/") for total in TOTALS):
        return seed
    values = (base, seed, other)
    if all(isinstance(v, dict) for v in values) and len({byml.node_type(v) for v in values}) == 1:
        keys = [*seed, *(k for k in other if k not in seed)]
        merged = {k: merge(*(v.get(k, MISSING) for v in values), f"{path}/{k}") for k in keys}
        return type(seed)({k: v for k, v in merged.items() if v is not MISSING})
    if all(isinstance(v, list) for v in values):
        if key := _row_key(*values):
            return _merge_rows(*values, key, path)
        if len(base) == len(seed) == len(other):
            return [merge(b, s, o, f"{path}/{i}") for i, (b, s, o) in enumerate(zip(*values, strict=True))]
    raise MergeError(f"both mods change {path or '/'} in different ways")


def _merge_rows(base: list, seed: list, other: list, key: str, path: str) -> list:
    tables = [{row[key]: row for row in rows} for rows in (base, seed, other)]
    names = [*tables[1], *(name for name in tables[2] if name not in tables[1])]
    rows = [merge(*(t.get(name, MISSING) for t in tables), f"{path}[{name}]") for name in names]
    rows = [row for row in rows if row is not MISSING]
    ids = [[row[key] for row in table] for table in (base, seed, other)]
    if all(one == sorted(one) for one in ids):  # the actor tables keep their rows in name order; the flag lists do not
        rows.sort(key=lambda row: row[key])
    return rows


def lost(base, mod, merged, path: str = "") -> list[str]:
    """Every change ``mod`` made to ``base`` that ``merged`` does not hold. A separate walk, so it checks merge()."""
    if path in TOTALS or _same(mod, base) or _same(mod, merged):
        return []
    values = (base, mod, merged)
    if all(isinstance(v, dict) for v in values):
        pairs = values
    elif all(isinstance(v, list) for v in values) and (key := _row_key(*values)):
        pairs = [{row[key]: row for row in v} for v in values]
    elif all(isinstance(v, list) for v in values) and len({len(v) for v in values}) == 1:
        pairs = [dict(enumerate(v)) for v in values]
    else:
        return [path or "/"]
    names = dict.fromkeys([*pairs[0], *pairs[1]])
    return [d for n in names for d in lost(*(p.get(n, MISSING) for p in pairs), f"{path}/{n}")]


def check_save_layout(tree) -> None:
    """The entry-table ends the merged flags give, by Clawshot's own count, must be what MetaData says."""
    data, meta = tree["Data"], tree["MetaData"]
    want = (
        gifts._table_end(data, lambda t, e: int(e["SaveFileIndex"]) == gifts.SAVE_FILE),
        gifts._table_end(data, lambda t, e: t not in gifts.UNSAVED_TYPES),
    )
    found = (int(meta["SaveDataOffsetPos"][gifts.SAVE_FILE]), int(meta["AllDataSaveOffset"]))
    if want != found:
        raise MergeError(f"the merged flag list's save layout is {found}, but its flags need {want}")
    hashes = [int(e["Hash"]) for entries in data.values() for e in entries]
    if len(hashes) != len(set(hashes)):
        raise MergeError("the merged flag list names one flag twice")


def _files(root: Path) -> dict[str, Path]:
    return {f.relative_to(root).as_posix(): f for f in sorted(root.rglob("*")) if f.is_file()}


def check_archive(name: str, base: bytes, seed: bytes, other: bytes) -> None:
    """Longshot merges a text archive one inner file at a time, so both mods may not change the same one."""
    b, s, o = (sarc.read(x) for x in (base, seed, other))
    for member in sorted(s.keys() & o.keys()):
        if s[member] != o[member] and b.get(member) not in (s[member], o[member]):
            raise MergeError(f"{name}: both mods change {member}")


def run(source, seed_dir: Path, mod_dir: Path) -> dict:
    """Merge ``mod_dir`` into the seed folder ``seed_dir``. Nothing is written unless every file merges."""
    if (seed_dir / REPORT).exists():
        raise MergeError(f"{seed_dir} is already merged with a mod")
    seed_root, mod_root = seed_dir / "romfs", mod_dir / "romfs"
    for root in (seed_root, mod_root):
        if not root.is_dir():
            raise MergeError(f"no romfs folder: {root}")
    seed_files, mod_files = _files(seed_root), _files(mod_root)
    shared = sorted(seed_files.keys() & mod_files.keys())
    dicts = zsdic.Dictionaries.from_pack(source.read(zsdic.PACK_PATH))

    def three(name):
        raw = source.read(name), seed_files[name].read_bytes(), mod_files[name].read_bytes()
        return [dicts.decompress(name, data) for data in raw]

    out, merged_sizes, left = {}, {}, []
    for name in shared:
        if name in TABLES:
            base, seed, other = (byml.load(data) for data in three(name))
            tree = merge(base.root, seed.root, other.root)
            if name == GAME_DATA_LIST:
                check_save_layout(tree)
            seed.root = tree
            data = byml.dump(seed)
            written = byml.read(data)
            if difference := byml.difference(tree, written):
                raise MergeError(f"{name}: the written file does not read back: {difference}")
            for who, mod in (("seed", byml.load(three(name)[1]).root), ("other mod", other.root)):
                if missing := lost(base.root, mod, written):
                    raise MergeError(f"{name}: the {who} lost {len(missing)} changes, first {missing[0]}")
            out[name] = dicts.compress(name, data)
            merged_sizes[name] = _entry_for(name, data)
        elif name.startswith("Mals/"):
            check_archive(name, *three(name))
            left.append(name)
        elif name == rstb.TABLE_PATH:
            left.append(name)
        elif seed_files[name].read_bytes() != mod_files[name].read_bytes():
            raise MergeError(f"both mods hold {name}, and nothing merges that file yet")
    if merged_sizes:
        # A merged table is bigger than either mod's own, so the seed's size table must allow for it.
        name = rstb.TABLE_PATH
        packed = seed_files[name].read_bytes() if name in seed_files else source.read(name)
        table = rstb.read(dicts.decompress(name, packed))
        others = [table]
        if name in mod_files:
            others.append(rstb.read(dicts.decompress(name, mod_files[name].read_bytes())))
        for path, size in merged_sizes.items():
            merged_sizes[path] = max(size, *(t.get(path) or 0 for t in others))
            table.set(path, merged_sizes[path])
        out[name] = dicts.compress(name, rstb.write(table))
    for name, data in out.items():
        target = seed_root / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    report = {
        "beside": mod_dir.name,
        "merged": [name for name in shared if name in TABLES],
        "left_to_longshot": left,
        "size_entries": merged_sizes,
        "order": "This seed must be lower in Longshot's mod list than the mod it is merged with.",
    }
    (seed_dir / REPORT).write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    return report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--romfs", required=True, type=Path)
    parser.add_argument("--seed-dir", required=True, type=Path, help="changed in place")
    parser.add_argument("--beside", required=True, type=Path, help="the other mod's folder (only read)")
    args = parser.parse_args(argv)
    try:
        with open_source(args.romfs) as source:
            report = run(source, args.seed_dir, args.beside)
    except (MergeError, PackError, OSError, ValueError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 1
    print(f"merged with {report['beside']}: {', '.join(report['merged']) or 'no shared tables'}")
    print(f"left to Longshot's own merging: {', '.join(report['left_to_longshot']) or 'nothing'}")
    print(report["order"])
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""Tests for merge_beside.py on made-up tables; no game files. They need CLAWSHOT_DIR, like the others that use Clawshot."""

import json
import os
import sys
from pathlib import Path

import pytest

CLONE = os.environ.get("CLAWSHOT_DIR") or os.environ.get("CLAWSHOT_CLONE")
if not CLONE:
    pytest.skip("set CLAWSHOT_DIR to a Clawshot checkout", allow_module_level=True)
pytest.importorskip("zstandard")
sys.path.insert(0, str(Path(CLONE).resolve() / "src"))

import merge_beside as mb  # noqa: E402
from clawshot.formats import byml, rstb, sarc, zsdic  # noqa: E402
from clawshot.formats.byml import I32, U32  # noqa: E402
from clawshot.patch import gifts  # noqa: E402

MALS = "Mals/USen.Product.110.sarc.zs"


def flag(key, value=False):
    return {"DefaultValue": value, "Hash": U32(key), "ResetTypeValue": I32(8), "SaveFileIndex": I32(0)}


def flags(bools, ints=(5,)):
    data = {"Bool": [flag(k, v) for k, v in bools.items()], "Int": [flag(k, I32(0)) for k in ints]}
    end = 0x20 + 8 * (len(bools) + len(ints) + 1 + len(gifts.TYPES))
    meta = {"SaveDataOffsetPos": [I32(end), I32(7)], "SaveDataSize": [I32(end + 100), I32(9)]}
    return {"Data": data, "MetaData": {**meta, "AllDataSaveOffset": I32(end), "AllDataSaveSize": I32(end + 100)}}


def actors(**rows):
    return [{"__RowId": name, **row} for name, row in sorted(rows.items())]


class Source:
    def __init__(self, files):
        self.files = files

    def read(self, name):
        return self.files[name]


@pytest.fixture
def world(tmp_path):
    """The game's files, and a writer of mod folders packed like them."""
    import zstandard

    names = zsdic.DICTIONARY_NAMES
    samples = [bytes([i % 251, i % 7, i % 13]) * 40 + str(i).encode() for i in range(400)]
    raw = {n: zstandard.train_dictionary(1024, samples, dict_id=i + 1).as_bytes() for i, n in enumerate(names)}
    pack = zstandard.ZstdCompressor().compress(sarc.write(raw))
    dicts = zsdic.Dictionaries.from_pack(pack)

    def encode(name, value):
        if name == rstb.TABLE_PATH:
            table = rstb.ResourceSizeTable()
            for path, size in value.items():
                table.set(path, size)
            data = rstb.write(table)
        elif name.startswith("Mals/"):
            data = sarc.write(value)
        else:
            data = byml.dump(byml.Document(value, "big" if name == mb.GAME_DATA_LIST else "little"))
        return dicts.compress(name, data)

    base = {
        mb.GAME_DATA_LIST: flags({9: False, 3: False}),
        mb.ACTOR_INFO: actors(B_Link={"Heap": I32(1), "Model": "a"}, D_Tree={"Heap": I32(2)}),
        MALS: {"menu.msbt": b"m", "item.msbt": b"i"},
        rstb.TABLE_PATH: {mb.GAME_DATA_LIST: 10, mb.ACTOR_INFO: 9_000_000},
    }
    source = Source({zsdic.PACK_PATH: pack, **{n: encode(n, v) for n, v in base.items()}})

    def mod(name, files):
        for path, value in files.items():
            target = tmp_path / name / "romfs" / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(encode(path, value))
        return tmp_path / name

    def read(folder, name):
        return dicts.decompress(name, (folder / "romfs" / name).read_bytes())

    return source, mod, read


SEED = {
    mb.GAME_DATA_LIST: flags({9: True, 3: False, 100: False, 101: False}),
    mb.ACTOR_INFO: actors(B_Link={"Heap": I32(1), "Model": "a"}, C_Nothing={"Heap": I32(4)}, D_Tree={"Heap": I32(2)}),
    MALS: {"menu.msbt": b"m", "item.msbt": b"seed"},
    rstb.TABLE_PATH: {mb.GAME_DATA_LIST: 11, mb.ACTOR_INFO: 9_000_000},
}
MOD = {
    mb.GAME_DATA_LIST: flags({9: False, 3: False, 50: True}, ints=(5, 60)),
    mb.ACTOR_INFO: actors(B_Link={"Heap": I32(8), "Model": "a"}, D_Tree={"Heap": I32(2)}),
    MALS: {"menu.msbt": b"mod", "item.msbt": b"i"},
    rstb.TABLE_PATH: {mb.GAME_DATA_LIST: 12, mb.ACTOR_INFO: 9_500_000},
}


def test_both_mods_changes_are_kept(world):
    source, mod, read = world
    seed, other = mod("seed", SEED), mod("other", MOD)
    texts = (seed / "romfs" / MALS).read_bytes()
    report = mb.run(source, seed, other)

    tree = byml.read(read(seed, mb.GAME_DATA_LIST))
    assert {int(e["Hash"]): e["DefaultValue"] for e in tree["Data"]["Bool"]} == {
        9: True, 3: False, 100: False, 101: False, 50: True,
    }
    assert [int(e["Hash"]) for e in tree["Data"]["Int"]] == [5, 60]
    # two flags from the seed and two from the other mod, eight bytes each
    base = flags({9: False, 3: False})["MetaData"]
    assert int(tree["MetaData"]["AllDataSaveSize"]) == int(base["AllDataSaveSize"]) + 32
    assert [int(n) for n in tree["MetaData"]["SaveDataSize"]] == [int(base["SaveDataSize"][0]) + 32, 9]

    rows = byml.read(read(seed, mb.ACTOR_INFO))
    assert [row["__RowId"] for row in rows] == ["B_Link", "C_Nothing", "D_Tree"]
    assert int(rows[0]["Heap"]) == 8

    table = rstb.read(read(seed, rstb.TABLE_PATH))
    assert table.get(mb.GAME_DATA_LIST) >= len(read(seed, mb.GAME_DATA_LIST)) + 288
    assert table.get(mb.ACTOR_INFO) == 9_500_000  # never below what either mod asked for
    assert (seed / "romfs" / MALS).read_bytes() == texts
    assert report["left_to_longshot"] == [MALS, rstb.TABLE_PATH]
    with pytest.raises(mb.MergeError, match="already merged"):
        mb.run(source, seed, other)


@pytest.mark.parametrize(
    ("name", "seed_value", "mod_value", "where"),
    [
        (mb.ACTOR_INFO, actors(B_Link={"Heap": I32(3), "Model": "a"}, D_Tree={"Heap": I32(2)}), None, "B_Link.*Heap"),
        (mb.ACTOR_INFO, actors(D_Tree={"Heap": I32(2)}), None, "B_Link"),
        (mb.GAME_DATA_LIST, flags({9: False, 3: False, 50: False}), None, "50"),
        (MALS, {"menu.msbt": b"other", "item.msbt": b"i"}, None, "menu.msbt"),
        ("RSDB/Unknown.Product.111.rstbl.byml.zs", [I32(1)], [I32(2)], "nothing merges"),
    ],
)
def test_a_clash_stops_the_merge_and_writes_nothing(world, name, seed_value, mod_value, where):
    source, mod, _ = world
    seed = mod("seed", {**SEED, name: seed_value})
    other = mod("other", {**MOD, name: MOD.get(name) if mod_value is None else mod_value})
    before = {f: f.read_bytes() for f in seed.rglob("*") if f.is_file()}
    with pytest.raises(mb.MergeError, match=where):
        mb.run(source, seed, other)
    assert {f: f.read_bytes() for f in seed.rglob("*") if f.is_file()} == before


def test_the_check_notices_a_lost_change():
    base, mod = actors(A={"x": I32(1)}), actors(A={"x": I32(2)}, B={"x": I32(3)})
    assert mb.lost(base, mod, mod) == []
    assert len(mb.lost(base, mod, base)) == 2


def test_a_wrong_save_layout_is_refused():
    tree = flags({9: False})
    tree["MetaData"]["AllDataSaveOffset"] = I32(1)
    with pytest.raises(mb.MergeError, match="save layout"):
        mb.check_save_layout(tree)

"""Make Link's adult gauntlets, tunics and special boots draw nothing, on anyone, while they still work.

    python hide_gear.py --game GAME.nup --clawshot CLAWSHOT/src --out DIR [--only Armor_Adult_Gauntlet_Gold ...]

Two changes an actor, both made from the player's own copy of the game (this script holds no game data):

- Model/<actor>.<actor>.bfres.zs: every material's visible flag goes from 1 to 0, one byte a material, and nothing else.
  It is how the game itself makes gear that shows nothing (Armor_Adult_Default_Head, Armor_Adult_Normal). The bones,
  which the gear's physics names, stay.
- Pack/Actor/<actor>.pack.zs: its ArmorParam no longer lists parts of the wearer to hide (HideMaterialGroupNameList),
  so the wearer's own gloves, boots or clothes stay on.

Every file is read back and checked before the script says it is done. The files made hold game data: keep them on your
own computer. The size table needs no change here: no file or pack member grows.
"""

import argparse
import struct
import sys
from pathlib import Path

GEAR = (
    "Armor_Adult_Gauntlet_Silver",
    "Armor_Adult_Gauntlet_Gold",
    "Armor_Adult_Goron",
    "Armor_Adult_Zora",
    "Armor_Adult_HeavyBoot",
    "Armor_Adult_HoverBoot",
)
HIDES = "HideMaterialGroupNameList"
# In a BFRES: the first model's place. In a model (FMDL): its materials' place and their count.
MODEL, MATERIALS, MATERIAL_COUNT = 0x28, 0x38, 0x6C
# A material (FMAT): its bytes, and its flags, whose lowest bit is "visible".
MATERIAL_SIZE, MATERIAL_FLAGS, VISIBLE = 0xB0, 0x04, 1


class GearError(ValueError):
    pass


def need(ok, why: str) -> None:
    if not ok:
        raise GearError(why)


def flag_places(model: bytes) -> list[int]:
    """Where each material's flags are. Anything not laid out as expected is an error."""
    need(model[:4] == b"FRES", "not a BFRES file")
    at = struct.unpack_from("<Q", model, MODEL)[0]
    need(model[at : at + 4] == b"FMDL", "no model where one was expected")
    first = struct.unpack_from("<Q", model, at + MATERIALS)[0]
    count = struct.unpack_from("<H", model, at + MATERIAL_COUNT)[0]
    places = [first + i * MATERIAL_SIZE for i in range(count)]
    need(count and all(model[p : p + 4] == b"FMAT" for p in places), "no material where one was expected")
    need(count == model.count(b"FMAT") and model.count(b"FMDL") == 1, "more models or materials than expected")
    return [p + MATERIAL_FLAGS for p in places]


def flags(model: bytes) -> list[int]:
    return [struct.unpack_from("<I", model, p)[0] for p in flag_places(model)]


def hidden_model(model: bytes) -> bytes:
    need(set(flags(model)) == {VISIBLE}, f"material flags other than {VISIBLE}: {flags(model)}")
    out = bytearray(model)
    for p in flag_places(model):
        struct.pack_into("<I", out, p, 0)
    return bytes(out)


def armor_member(files: dict[str, bytes], actor: str, byml) -> str:
    """The ArmorParam the actor itself names."""
    own = [k for k in files if k.startswith(f"Actor/{actor}.") and k.endswith(".bgyml")]
    need(len(own) == 1, f"{actor}: {len(own)} actor files in its pack")
    ref = byml.read(files[own[0]])["Components"]["ArmorRef"].removeprefix("?")
    need(ref in files, f"{actor}: its pack has no {ref}")
    return ref


def make(actor: str, source, dic, out: Path, byml, sarc) -> None:
    model_path = f"Model/{actor}.{actor}.bfres.zs"
    pack_path = f"Pack/Actor/{actor}.pack.zs"
    model = dic.decompress(model_path, source.read(model_path))
    pack = dic.decompress(pack_path, source.read(pack_path))
    files = sarc.read(pack)
    need(sarc.read(sarc.write(files)) == files, f"{actor}: its pack does not survive being written")

    member = armor_member(files, actor, byml)
    param = byml.read(files[member])
    hides = [str(x) for x in param.get(HIDES, [])]
    need(hides, f"{actor}: {member} hides nothing already")
    changed = {**files, member: byml.write({k: v for k, v in param.items() if k != HIDES})}

    for path, data in ((model_path, hidden_model(model)), (pack_path, sarc.write(changed))):
        target = out / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(dic.compress(path, data))

    # Read back from the disk, against the game's own.
    new = dic.decompress(model_path, (out / model_path).read_bytes())
    places = flag_places(model)
    need(len(new) == len(model), f"{actor}: the model's size changed")
    need([i for i in range(len(new)) if new[i] != model[i]] == places, f"{actor}: other bytes of the model changed")
    need(set(flags(new)) == {0}, f"{actor}: a material is still visible")
    back = sarc.read(dic.decompress(pack_path, (out / pack_path).read_bytes()))
    need(list(back) == list(files), f"{actor}: the pack's list of files changed")
    need([k for k in files if back[k] != files[k]] == [member], f"{actor}: other files of the pack changed")
    now = byml.read(back[member])
    need(HIDES not in now and byml.same({**now, HIDES: param[HIDES]}, param), f"{actor}: other settings changed")
    need(len(back[member]) <= len(files[member]), f"{actor}: {member} grew, so the size table would need a change")
    print(f"{actor}: {len(places)} materials hidden; no longer hides {', '.join(hides)}")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--game", type=Path, required=True, help="your own game file, or a folder Clawshot can read")
    ap.add_argument("--clawshot", type=Path, required=True, help="Clawshot's src folder")
    ap.add_argument("--out", type=Path, required=True, help="the romfs folder to write (must be new or empty)")
    ap.add_argument("--only", nargs="+", choices=GEAR, default=GEAR, metavar="ACTOR", help="these actors alone")
    args = ap.parse_args()
    if args.out.exists() and any(args.out.iterdir()):
        ap.error(f"{args.out} is not empty")
    sys.path.insert(0, str(args.clawshot))
    from clawshot.formats import byml, sarc, zsdic
    from clawshot.pack.source import open_source

    with open_source(args.game) as source:
        dic = zsdic.Dictionaries.from_pack(source.read(zsdic.PACK_PATH))
        for actor in args.only:
            make(actor, source, dic, args.out, byml, sarc)
    print(f"Done: {len(args.only) * 2} files in {args.out}, all read back and checked.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

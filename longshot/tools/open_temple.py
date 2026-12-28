"""Take away the two invisible walls that keep a child out of the Forest Temple.

    python open_temple.py --game GAME.nup --clawshot CLAWSHOT/src --out DIR

The child's Sacred Forest Meadow has two invisible boxes at the temple's entrance that the adult's lacks. The game keeps
their collision ready-made in the map's own collision file, one entry a wall. This moves those two entries far below the
map, where nothing can touch them: the height of each, four bytes, and nothing else. The search tree over the walls
stays as it is; it still points at the two, and finds them gone from there.

It is made from the player's own copy of the game (this script holds no game data), read back and checked before the
script says it is done. The file made holds game data: keep it on your own computer. The size table needs no change
here: the file does not grow.
"""

import argparse
import struct
import sys
from pathlib import Path

FILE = "Phive/StaticCompoundBody/SacredForestMeadow/SacredForestMeadow_Child_X0_Z0.Nin_Ounce_NVN2.bphsc.zs"
# The two walls: the hash of each in the map's placement files, its place and its scale.
WALLS = {
    0xE9E0FFAF0473FC07: ((-6.944792, 118.487900), -117.598228, (1.464943, 2.874832, 2.874832)),
    0xA95B6CA35A9E7171: ((-8.667864, 122.866638), -128.828461, (7.5, 7.5, 7.5)),
}
DOWN = 2000.0
# In the file: a table of where its parts start. Part 1 is the actors' links; the shape block starts at 11, ends at 12.
PARTS, LINKS, LINKS_END, BLOCK, BLOCK_END = 0x0C, 1, 2, 11, 12
# A link: the numbers of the actor's first and last wall, then its hash (8 bytes) and words this script leaves alone.
LINK_SIZE, LINK_WALLS, LINK_HASH = 32, 0, 8
# A wall's entry in the shape block: turn (4 floats), place (3), one word, scale (3), its number (u16), the rest.
ENTRY_SIZE, PLACE, SCALE, NUMBER = 64, 16, 32, 44


class WallError(ValueError):
    pass


def need(ok, why: str) -> None:
    if not ok:
        raise WallError(why)


def sections(b: bytes, at: int, end: int, out: dict) -> dict:
    """The parts of a Havok TAG0 block by name: (start, end)."""
    while at + 8 <= end:
        word = struct.unpack_from(">I", b, at)[0]
        if not word:  # (the filling up to the next part)
            break
        size, name = word & 0x3FFFFFFF, bytes(b[at + 4 : at + 8])
        need(8 <= size <= end - at, "a shape block is not laid out as expected")
        out.setdefault(name, (at + 8, at + size))
        if not word & 0x40000000:
            sections(b, at + 8, at + size, out)
        at += size
    return out


def entries(b: bytes) -> list[int]:
    """Where each wall's entry of the first shape block is."""
    parts = struct.unpack_from("<19I", b, PARTS)
    need(b[:5] == b"Phive" and parts[-1] == len(b), "not the collision file expected")
    start, end = parts[BLOCK], parts[BLOCK_END]
    found = sections(b, start, end, {})
    need({b"TAG0", b"DATA", b"ITEM"} <= set(found), "no shape block where one was expected")
    data, (items, items_end) = found[b"DATA"][0], found[b"ITEM"]
    need(items_end - items >= 48, "the shape block lists too little")
    _, first, count = struct.unpack_from("<3I", b, items + 2 * 12)
    _, after, _ = struct.unpack_from("<3I", b, items + 3 * 12)
    need(count and 0 <= (after - first) - count * ENTRY_SIZE < 256, "the list of walls is not laid out as expected")
    return [data + first + i * ENTRY_SIZE for i in range(count)]


def links(b: bytes) -> dict[int, tuple[int, int]]:
    """Each actor's hash, with the first and last wall that is its own."""
    parts = struct.unpack_from("<19I", b, PARTS)
    out = {}
    need((parts[LINKS_END] - parts[LINKS]) % LINK_SIZE == 0, "the actors' links are not laid out as expected")
    for at in range(parts[LINKS], parts[LINKS_END], LINK_SIZE):
        out[struct.unpack_from("<Q", b, at + LINK_HASH)[0]] = struct.unpack_from("<2I", b, at + LINK_WALLS)
    return out


def heights(b: bytes) -> list[int]:
    """Where the height of each of the two walls is."""
    places, own = entries(b), links(b)
    now = {p: struct.unpack_from("<3f", b, p + PLACE) + struct.unpack_from("<3f", b, p + SCALE) for p in places}
    out = []
    for actor, ((x, y), z, scale) in WALLS.items():
        need(actor in own and own[actor][0] == own[actor][1], f"{actor:#x}: not one wall of its own")
        want = (x, y, z, *scale)
        hits = [p for p, had in now.items() if all(abs(a - c) < 1e-3 for a, c in zip(had, want))]
        need(len(hits) == 1, f"{actor:#x}: {len(hits)} walls at its place")
        number = struct.unpack_from("<H", b, hits[0] + NUMBER)[0]
        need(number == own[actor][0], f"{actor:#x}: the wall at its place is another actor's")
        out.append(hits[0] + PLACE + 4)
    return out


def opened(b: bytes) -> bytes:
    out = bytearray(b)
    for at in heights(b):
        struct.pack_into("<f", out, at, struct.unpack_from("<f", b, at)[0] - DOWN)
    return bytes(out)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--game", type=Path, required=True, help="your own game file, or a folder Clawshot can read")
    ap.add_argument("--clawshot", type=Path, required=True, help="Clawshot's src folder")
    ap.add_argument("--out", type=Path, required=True, help="the romfs folder to write (must be new or empty)")
    args = ap.parse_args()
    if args.out.exists() and any(args.out.iterdir()):
        ap.error(f"{args.out} is not empty")
    sys.path.insert(0, str(args.clawshot))
    from clawshot.formats import zsdic
    from clawshot.pack.source import open_source

    with open_source(args.game) as source:
        dic = zsdic.Dictionaries.from_pack(source.read(zsdic.PACK_PATH))
        old = dic.decompress(FILE, source.read(FILE))
    target = args.out / FILE
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(dic.compress(FILE, opened(old)))

    # Read back from the disk, against the game's own.
    new, places = dic.decompress(FILE, target.read_bytes()), heights(old)
    need(len(new) == len(old), "the file's size changed")
    changed = [i for i in range(len(new)) if new[i] != old[i]]
    need(changed and all(any(p <= i < p + 4 for p in places) for i in changed), "other bytes of the file changed")
    need(entries(new) == entries(old) and links(new) == links(old), "the file no longer reads the same")
    moved = [p for p in entries(new) if new[p : p + ENTRY_SIZE] != old[p : p + ENTRY_SIZE]]
    need(len(moved) == len(WALLS), f"{len(moved)} walls changed, not {len(WALLS)}")
    for p in places:
        was, now = (struct.unpack_from("<f", b, p)[0] for b in (old, new))
        print(f"wall at {p:#x}: height {was:.2f} -> {now:.2f}")
    print(f"Done: {len(moved)} of {len(entries(old))} walls moved, {len(changed)} bytes changed, in {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

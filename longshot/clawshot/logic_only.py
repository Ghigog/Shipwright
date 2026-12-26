"""Fill and check a Seven Sages seed without game files. Run by ``seven_sages.py --logic-only``, inside Clawshot.

It takes the same arguments as ``python -m clawshot`` and writes ``<out>/spoiler.json`` only (no mod folder).
It follows Clawshot's own spec steps (``gifts.seed_setup`` and ``patch.make_seed``). Where those read the census,
it uses the dump-free upper bound Clawshot's app uses (``gifts.movable_checks``), so a real run can still differ.
"""

import contextlib
import importlib
import io
import json
import sys
from dataclasses import replace
from pathlib import Path

import replay
from clawshot.__main__ import main as clawshot_main
from clawshot.generate import FillError, Settings, generate, prepare, sage_start, spoiler_json
from clawshot.patch import gifts, scrubs
from clawshot.patch import trade as trade_patch
from clawshot.world.load import load_spec


def settings_from(args: list[str]) -> Settings:
    """Clawshot's own parser and validation, through ``--print-settings``."""
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        clawshot_main([*args, "--print-settings"])
    return Settings.from_string(out.getvalue().strip())


def prepare_logic(settings: Settings) -> tuple[dict, Settings]:
    """The spec and settings a seed fills with."""
    spec = load_spec()
    if gifts.SHUFFLE in settings.shuffle:
        spec = gifts.logic_spec(spec, settings)
        kinds = (t for s in settings.shuffle for t in (gifts.GIFT_TYPES if s == gifts.SHUFFLE else (s,)))
        settings = replace(settings, shuffle=tuple(dict.fromkeys(kinds)))
        _, world = prepare(spec, settings)
        moved = gifts.movable_checks(world, gifts.load())
        actors = trade_patch.actor_table(settings.shuffle_trade_items)
        # The census would give the actors that stand in chests; the world's own chest items stand in for them.
        chests = {actors.actors.get(loc.vanilla) for loc in world.locations.values() if loc.type == "Chest"}
        held = gifts.held_items(
            world,
            [world.locations[name].vanilla for name in moved],
            actors,
            chests,
            songs=settings.songs,
            token_shuffle="Token" in settings.shuffle,
            floor_kinds=gifts.floor_kinds(settings.shuffle),
        )
        songs = (gifts.SONG_TYPE,) if settings.songs == "song" else ()
        settings = replace(
            settings,
            item_location_types={**settings.item_location_types, **held},
            exclusive_location_types=(
                *(t for t in settings.exclusive_location_types if t != gifts.SONG_TYPE),
                *songs,
            ),
        )
        spec = gifts.restrict_spec(spec, moved)
    if scrubs.SHUFFLE in settings.shuffle:
        spec, settings, _ = scrubs.seed_setup(spec, settings)
    return spec, settings


fill = importlib.import_module("clawshot.generate.fill")  # the package re-exports a function of this name


def chest_counts(result) -> dict:
    """Ticket 21's numbers over the shuffled locations: chests, chests holding junk (neither progression nor priority),
    important items (progression) and how many sit outside chests."""
    world = result.world
    item = {name: world.items[result.placements[name]] for name in result.shuffled}
    chests = [name for name in result.shuffled if world.locations[name].type == "Chest"]
    important = [name for name in result.shuffled if item[name].progression]
    return {
        "chests": len(chests),
        "chests_holding_junk": sum(not (item[name].progression or item[name].priority) for name in chests),
        "important_items": len(important),
        "important_outside_chests": sum(world.locations[name].type != "Chest" for name in important),
        "priority_items": sum(item[name].priority and not item[name].progression for name in result.shuffled),
        "priority_in_chests": sum(item[name].priority and not item[name].progression for name in chests),
    }


def main(argv: list[str] | None = None) -> int:
    args = list(sys.argv[1:] if argv is None else argv)
    seed = int(args[args.index("--seed") + 1])
    out = Path(args[args.index("--out") + 1])
    spec, settings = prepare_logic(settings_from(args))
    try:
        result = generate(spec, seed, settings)
    except FillError as e:
        print(f"error: {e}", file=sys.stderr)
        return 1
    important = {
        name: result.placements[name]
        for name in settings.excluded_locations
        if result.world.items[result.placements[name]].progression
    }
    start = sage_start.load()
    if start is not None:
        held = sage_start.spare_copies(settings)
        again = {name: result.placements[name] for name in result.shuffled if result.placements[name] in held}
        if again:
            print(f"error: the sage's own kit is in the world: {again}", file=sys.stderr)
            return 1
        replay.check(result, start)
    if important:
        print(f"error: excluded checks hold important items: {important}", file=sys.stderr)
        return 1
    out.mkdir(parents=True, exist_ok=True)
    (out / "spoiler.json").write_text(spoiler_json(result), encoding="utf-8")
    print(f"logic only: seed {seed}: {len(result.shuffled)} locations shuffled, {len(result.spheres)} spheres")
    print("chest counts: " + json.dumps({**chest_counts(result), "fallbacks": getattr(fill, "CHEST_FIRST_FALLBACKS", None)}, sort_keys=True))
    for name in settings.excluded_locations:
        print(f"  {name}: {result.placements[name]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

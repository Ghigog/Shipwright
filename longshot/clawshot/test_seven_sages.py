"""Tests for the Seven Sages wrapper. They need no game files.

Some checks compare against a Clawshot checkout; they run when CLAWSHOT_DIR (or CLAWSHOT_CLONE) names one and skip
otherwise. Run:  python -m pytest -q longshot/clawshot/test_seven_sages.py
"""

import json
import os
import re
import subprocess
import sys
import tomllib
from pathlib import Path

import pytest

import seven_sages as ss

HERE = Path(__file__).resolve().parent
NOBODY = [
    "Song from Saria",
    "GC Darunias Joy",
    "Sheik in Forest",
    "Sheik in Crater",
    "Sheik in Kakariko",
    "Sheik at Temple",
    "Sheik at Colossus",
    "Sheik in Ice Cavern",
    "ToT Light Arrows Cutscene",
    "LW Gift from Saria",
    "Song from Impa",
    "HF Ocarina of Time Item",
    "Song from Ocarina of Time",
]
SAGES = ["rauru", "saria", "darunia", "ruto", "impa", "nabooru", "zelda"]
CLONE = os.environ.get("CLAWSHOT_DIR") or os.environ.get("CLAWSHOT_CLONE")
needs_clone = pytest.mark.skipif(not CLONE, reason="set CLAWSHOT_DIR to a Clawshot checkout")


@pytest.fixture(scope="module")
def copy():
    """The patched copy every clone test uses, so nothing is ever written into the checkout."""
    with ss.patched_copy(Path(CLONE).resolve()) as path:
        yield path


def _args(sage: str, seed: str = "abc", forest_ok: bool | None = True) -> list[str]:
    args, _ = ss.build_args(sage, seed, Path("out-test"), None, forest_open_ok=forest_ok)
    return args


def _value_after(args: list[str], flag: str) -> list[str]:
    i = args.index(flag)
    out = []
    for token in args[i + 1 :]:
        if token.startswith("--"):
            break
        out.append(token)
    return out


@pytest.mark.parametrize("sage", SAGES)
def test_forced_options_are_always_passed(sage):
    args = _args(sage)
    assert _value_after(args, "--songs") == ["anywhere"]
    assert _value_after(args, "--exclude-locations") == NOBODY
    assert _value_after(args, "--forest") == ["open"]


def test_forest_open_only_when_clawshot_lists_it():
    assert "--forest" not in _args("impa", forest_ok=False)
    assert "--forest" in _args("impa", forest_ok=True)


def test_nothing_undoes_the_forced_options():
    for sage in SAGES:
        args = _args(sage)
        assert _value_after(args, "--skip") == ["intro", "saria", "deku_tree", "kaepora"]
        assert "--songs" in args and args[args.index("--songs") + 1] != "song"
        assert _value_after(args, "--forest") != ["closed"]
        assert all(name in _value_after(args, "--exclude-locations") for name in NOBODY)


def test_the_wrapper_has_no_way_to_turn_a_forced_option_off():
    with pytest.raises(SystemExit):
        ss.main(["--sage", "impa", "--seed", "1", "--out", "x", "--songs", "song"])
    with pytest.raises(SystemExit):
        ss.main(["--sage", "impa", "--seed", "1", "--out", "x", "--forest", "closed"])


def test_unknown_sage_is_refused():
    with pytest.raises(ss.OverlayError):
        ss.build_args("mido", "1", Path("x"), None)


def test_the_whole_kit_is_reported():
    args, report = ss.build_args("impa", "abc", Path("out-test"), None)
    assert _value_after(args, "--starting-items") == ["Hookshot", "Magic Meter (Single)"] == report["kit_from_seed"]
    assert report["kit_from_mod"] == ["Lens of Truth", "Zeldas Letter"]
    assert [item["item"] for item in report["kit_not_counted"]] == ["Bunny Hood"]


# The mod's own names (seven-sages/src/sages/kits.ts) for the items in sages.toml.
GAME_NAMES = {
    "Item_Hammer": "Megaton Hammer",
    "Weapon_Range_Bow": "Bow",
    "Item_Arrow_Light": "Light Arrows",
    "Item_FairyBless_MP": "Magic Meter (Single)",
    "Item_FairyBless_MPDouble": "Magic Meter (Double)",
    "Item_Ocarina_Fairy": "Fairy Ocarina",
    "Item_Ocarina_Time": "Ocarina of Time",
    "Item_Melody_SariaSong": "Sarias Song",
    "Item_Melody_ZeldaLullaby": "Zeldas Lullaby",
    "Item_DekuStick": "Deku Sticks",
    "Item_DekuNut": "Deku Nuts",
    "Item_BombBag_Small": "Bomb Bag",
    "Item_Gauntlet_Goron": "Goron Bracelet",
    "Armor_Adult_Goron": "Goron Tunic",
    "Armor_Adult_Zora": "Zora Tunic",
    "Armor_Adult_HeavyBoot": "Iron Boots",
    "Armor_Adult_HoverBoot": "Hover Boots",
    "Armor_Child_Mask_Bunny": "Bunny Hood",
    "Item_Bombchu": "Bombchus",
    "Item_Scale_Gold": "Golden Scale",
    "Item_Hookshot": "Hookshot",
    "Item_GlassTruth": "Lens of Truth",
    "Weapon_Shield_Mirror": "Mirror Shield",
    "Item_FaroreWind": "Farores Wind",
    "Item_NayruLove": "Nayrus Love",
    "Item_DinFire": "Dins Fire",
}
CONTAINED = {
    "Item_Quiver_Small", "Item_Arrow_Normal", "Item_Bomb",  # come with the bow and the bomb bag
    "Item_StickBag_Small", "Item_NutBag_Small",  # only make room for sticks and nuts, which no seed relies on
}
GAME = HERE.parent / "seven-sages/src/sages"


def _game_kits() -> dict[str, set[str]]:
    text = (GAME / "kits.ts").read_text(encoding="utf-8")
    names = dict(re.findall(r'^(?:export )?const (\w+) = "(\w+)";', text, re.M))
    body = text[text.index("export const KITS") : text.index("export const kitOf")]
    kits = {}
    for key, block in re.findall(r"^  (\w+): \{\n(.*?)^  \},", body, re.M | re.S):
        block = re.sub(r"//.*", "", block)
        items = re.search(r"items: \[(.*?)^    \],", block, re.M | re.S).group(1)
        found = [quoted or names[const] for quoted, const in re.findall(r'item: (?:"(\w+)"|(\w+))', items)]
        if re.search(r"^\s*MAGIC,", items, re.M):
            found.append(names["MAGIC_ITEM"])
        kits[key] = {GAME_NAMES[item] for item in found if item not in CONTAINED}
    return kits


def _game_sages() -> dict[str, dict]:
    text = (GAME / "sages.ts").read_text(encoding="utf-8")
    rows = re.findall(r'\{ id: "(\w+)", name: "\w+", home: "([^"]+)",.*?age: "(\w+)", opens: \[(.*?)\]', text)
    return {key: {"home": home, "age": age, "opens": opens} for key, home, age, opens in rows}


def test_the_seed_and_the_game_give_the_same_kit():
    game, homes = _game_kits(), _game_sages()
    assert set(game) == set(homes) == set(SAGES)
    for key, sage in ss.load_sages().items():
        seed = {*sage["kit"], *sage["mod_items"], *(item["item"] for item in sage["uncounted"])}
        given = set(game[key])
        if "Magic Meter (Double)" in given:
            given.discard("Magic Meter (Single)")  # the double meter includes it
        if "gerudoCard" in homes[key]["opens"]:
            given.add("Gerudo Membership Card")
        assert seed == given, key


def test_the_game_gives_every_seeds_sage_what_the_logic_holds_for_all():
    text = (GAME / "kits.ts").read_text(encoding="utf-8")
    listed = text[text.index("export const SEED_ITEMS") :].split("];")[0]
    names = {"Item_ZeldaLetter": "Zeldas Letter"}
    assert [names[item] for item in re.findall(r'item: "(\w+)"', listed)] == ss.load_preset()["forced"]["mod_items"]


def test_the_seed_and_the_game_agree_on_age_and_home():
    for key, game in _game_sages().items():
        sage = ss.load_sages()[key]
        assert (sage["age"], sage["home"]) == (game["age"], game["home"]), key


# The outermost place an arrival in each home can be. A home that moves needs its region looked at again.
HOME_REGIONS = {
    "Hyrule Field": "Hyrule Field",
    "Sacred Forest Meadow": "SFM Entryway",
    "Goron City": "Goron City",
    "Zora's Domain": "Zoras Domain",
    "Graveyard": "Graveyard",
    "Gerudo Fortress": "GF Outside Gate",
    "Hyrule Castle": "Castle Grounds",
}


def test_each_home_has_its_region():
    for key, sage in ss.load_sages().items():
        assert sage["region"] == HOME_REGIONS[sage["home"]], key


def test_a_seed_text_gives_the_same_number_every_time():
    assert ss.seed_number("abc") == ss.seed_number("abc")
    assert ss.seed_number("abc") != ss.seed_number("abd")
    assert ss.seed_number("42") == 42


def test_dry_run_prints_the_command_and_the_kit(capsys):
    code = ss.main(["--sage", "zelda", "--seed", "7", "--out", "x", "--dry-run"])
    out = capsys.readouterr().out
    assert code == 0
    assert "command:" in out and "--songs anywhere" in out
    assert "Ocarina of Time" in out and "kit the seed gives" in out


def test_running_without_romfs_fails_clearly(tmp_path, monkeypatch, capsys):
    monkeypatch.delenv("OOT_ROMFS", raising=False)
    monkeypatch.setattr(ss, "probe_forest_open", lambda clawshot: None)
    code = ss.main(["--sage", "zelda", "--seed", "7", "--out", str(tmp_path / "o"), "--clawshot", str(tmp_path)])
    assert code == 2
    assert "romfs" in capsys.readouterr().err


def test_preset_file_matches_the_wrapper_forced_list():
    preset = tomllib.loads((HERE / "preset.toml").read_text(encoding="utf-8"))
    assert preset["forced"]["exclude_locations"] == NOBODY
    assert preset["forced"]["songs"] == "anywhere"


def test_songs_can_only_move_and_checks_hold_junk_with_the_gift_shuffle():
    assert "Gift" in _value_after(_args("impa"), "--shuffle")


def test_relative_paths_are_settled_before_clawshot_changes_folder(capsys, monkeypatch, tmp_path):
    monkeypatch.chdir(tmp_path)
    monkeypatch.delenv("CLAWSHOT_DIR", raising=False)
    monkeypatch.delenv("OOT_ROMFS", raising=False)
    assert ss.main(["--sage", "zelda", "--seed", "7", "--out", "seed", "--romfs", "dump", "--dry-run"]) == 0
    out = capsys.readouterr().out
    assert f"--out {tmp_path.resolve() / 'seed'}" in out and f"--romfs {tmp_path.resolve() / 'dump'}" in out


def test_a_patch_that_does_not_apply_stops_the_run(tmp_path):
    (tmp_path / "src/clawshot/app").mkdir(parents=True)
    (tmp_path / "src/clawshot/app/schema.py").write_text("something else\n", encoding="utf-8")
    with pytest.raises(ss.OverlayError, match="does not apply"), ss.patched_copy(tmp_path):
        pass


def test_preset_md_has_every_original_setting():
    src = os.environ.get("SOH_PRESET")
    if not src:
        pytest.skip("set SOH_PRESET to the original Seven Sages JSON")
    keys = json.loads(Path(src).read_text(encoding="utf-8"))["blocks"]["rando"]["gRandoSettings"]
    table = (HERE / "PRESET.md").read_text(encoding="utf-8")
    for key in keys:
        assert re.search(rf"^\| `{re.escape(key)}` \|", table, re.M), key


def test_preset_md_verdicts_are_known():
    table = (HERE / "PRESET.md").read_text(encoding="utf-8")
    rows = [line for line in table.splitlines() if line.startswith("| `")]
    assert rows
    for row in rows:
        verdict = row.split("|")[3].strip()
        assert verdict in {"matched", "partial", "missing", "not needed"}, row


# ---- against a Clawshot checkout -------------------------------------------------------------------------------------


def _clawshot_data_names() -> set[str]:
    names: set[str] = set()
    for path in (Path(CLONE) / "src/clawshot/data/world").glob("*.toml"):
        names.update(re.findall(r'^"([^"]+)"\s*=\s*\{', path.read_text(encoding="utf-8"), re.M))
        names.update(re.findall(r'^"([^"]+)"\s*=\s*"', path.read_text(encoding="utf-8"), re.M))
    return names


@needs_clone
def test_the_nine_names_exist_in_clawshot_data():
    names = _clawshot_data_names()
    missing = [name for name in NOBODY if name not in names]
    assert not missing, missing


@needs_clone
def test_the_kit_names_are_clawshot_starting_items(copy):
    code = (
        "import sys; sys.path.insert(0, sys.argv[1]);"
        "from clawshot.generate import starting; print('\\n'.join(starting.CHOICES))"
    )
    done = subprocess.run(
        [sys.executable, "-c", code, str(copy / "src")],
        capture_output=True, text=True, env={**os.environ, "PYTHONPATH": str(copy / "src")}, check=False,
    )
    if done.returncode != 0:
        pytest.skip(f"Clawshot needs its dependencies to import: {done.stderr.strip().splitlines()[-1:]}")
    choices = set(done.stdout.split("\n"))
    for key, sage in ss.load_sages().items():
        unknown = [item for item in sage["kit"] if item not in choices]
        assert not unknown, (key, unknown)


@needs_clone
def test_the_real_help_lists_forest_open(copy):
    assert ss.probe_forest_open(copy) is True


@needs_clone
def test_the_real_help_has_every_option_the_wrapper_passes(copy):
    text = ss._help_text(copy)
    for flag in ["--songs", "--exclude-locations", "--forest", "--shuffle", "--dungeon-items", "--door-of-time",
                 "--shop-slots", "--shop-prices", "--scrub-prices", "--scrub-price", "--big-poe-count",
                 "--gerudo-fortress", "--shuffle-master-sword", "--starting-full-wallet", "--logic",
                 "--starting-items"]:
        assert flag in text, flag


def _snapshot(root: Path) -> dict:
    return {
        path.relative_to(root).as_posix(): path.read_bytes()
        for path in root.rglob("*")
        if path.is_file() and ".git" not in path.parts
    }


@needs_clone
def test_the_patch_goes_to_a_copy_only():
    clone = Path(CLONE).resolve()
    before = _snapshot(clone)
    with ss.patched_copy(clone) as path:
        assert "Seven Sages" in (path / "src/clawshot/patch/gifts.py").read_text(encoding="utf-8")
    assert not path.exists()
    assert _snapshot(clone) == before


@needs_clone
@pytest.mark.parametrize("sage", SAGES)
def test_a_logic_only_seed_generates_with_junk_where_nobody_gives(sage, tmp_path):
    """Needs Clawshot's dependencies (uv, or zstandard in this Python). About 15 s a sage. A seed that cannot be
    finished from the sage's home, or that holds a second copy of the kit, fails inside ``logic_only.py``."""
    command = [sys.executable, str(HERE / "seven_sages.py"), "--sage", sage, "--seed", "1", "--logic-only",
               "--clawshot", CLONE, "--out", str(tmp_path / "seed")]
    done = subprocess.run(command, capture_output=True, text=True, timeout=300, check=False)
    assert done.returncode == 0, done.stderr[-2000:]
    spoiler = json.loads((tmp_path / "seed/spoiler.json").read_text(encoding="utf-8"))
    placements, start = spoiler["placements"], spoiler["sage_start"]
    table = ss.load_sages()[sage]
    assert (start["sage"], start["age"], start["region"]) == (sage, table["age"], table["region"])
    assert start["seed_marker"] == f"SevenSages.Seed.{sage}"
    once = {"Lens of Truth", "Megaton Hammer", "Hover Boots", "Iron Boots", "Goron Tunic", "Zora Tunic", "Mirror Shield"}
    assert not once & {*table["kit"], *table["mod_items"]} & set(placements.values())
    keys = {f"Small Key ({dungeon})" for dungeon in ss.start_keys(ss.load_preset())}
    assert {name for name, item in placements.items() if item in keys} <= {"Shadow Temple Freestanding Key"}
    junk = r"(Rupees? \(\d+\)|Arrows \(\d+\)|Bombs \(\d+\)|Deku (Nuts|Sticks?) \(\d+\)|Recovery Heart"
    junk += r"|Deku Seeds \(\d+\)|Scrub Business Seed|Magic Jar)"
    held = {name: placements.get(name) for name in NOBODY}
    assert all(item and re.fullmatch(junk, item) for item in held.values()), held


REPLAY_CHECK = """
import json, os, sys
sys.path.insert(0, sys.argv[1])
import logic_only, replay
from clawshot.generate import generate, sage_start
start = os.environ.pop(sage_start.START_ENV)
spec, settings = logic_only.prepare_logic(logic_only.settings_from(sys.argv[2:]))
seed = generate(spec, 1, settings)
os.environ[sage_start.START_ENV] = start
try:
    replay.check(seed, sage_start.load())
except replay.ReplayError as e:
    print("refused:", e)
"""


@needs_clone
def test_the_replay_refuses_a_seed_made_for_a_child_at_links_house(copy, tmp_path):
    """The seeds as they were before ticket 20: Rauru, an adult in the field, could not finish them."""
    start = tmp_path / "start.json"
    preset = {**ss.load_preset(), "start_keys": {"enabled": False}}
    start.write_text(json.dumps(ss.sage_start("rauru", ss.load_sages()["rauru"], preset)), encoding="utf-8")
    command = [*ss._base_command(copy)[:-2], "-c", REPLAY_CHECK, str(HERE), *_args("rauru", "1")]
    done = subprocess.run(command, cwd=copy, env=ss._env(copy, start), capture_output=True, text=True, check=False)
    assert done.stdout.startswith("refused:"), done.stdout + done.stderr[-2000:]


def test_chest_first_is_on_and_recorded_unless_set_to_0(monkeypatch, tmp_path):
    for value, on in ((None, True), ("", True), ("true", True), ("0", False)):
        if value is None:
            monkeypatch.delenv("CLAWSHOT_CHEST_FIRST", raising=False)
        else:
            monkeypatch.setenv("CLAWSHOT_CHEST_FIRST", value)
        assert ss._env(tmp_path)["CLAWSHOT_CHEST_FIRST"] == ("1" if on else "0")
        assert ss.build_args("ruto", "1", tmp_path, None)[1]["chest_first"] is on


@needs_clone
def test_every_story_skip_clawshot_has_is_on(copy):
    """A Clawshot update that adds or renames a skip shows up here."""
    listed = set(re.findall(r"^  --skip-([a-z-]+)", ss._help_text(copy), re.M))
    assert set(ss.load_preset()["skips"]["switches"]) == listed
    with (copy / "src/clawshot/data/fast_start.toml").open("rb") as f:
        starts = set(tomllib.load(f)["setting"])
    # Mido and the forest exit are what --forest open does.
    assert {*ss.load_preset()["skips"]["fast_start"], "mido", "forest_exit"} == starts


def test_one_switch_turns_the_starting_keys_off():
    preset, sage = ss.load_preset(), ss.load_sages()["saria"]
    locks = preset["start_keys"]["locks"]
    for enabled, keys in ((True, locks), (False, {})):
        chosen = {**preset, "start_keys": {"enabled": enabled, "locks": locks}}
        assert ss.sage_start("saria", sage, chosen)["start_keys"] == keys
        assert ss.build_args("saria", "1", Path("out"), None, preset=chosen)[1]["start_keys"] == keys


KEY_COUNT = """
import collections, json
from clawshot.generate import Settings, prepare
from clawshot.generate.fill import shuffled_locations
from clawshot.world.load import load_spec
settings = Settings(shuffle=("Chest",), door_of_time="open", logic={"free_time_travel": True})
_, world = prepare(load_spec(), settings)
names = [*shuffled_locations(world, settings), "Shadow Temple Freestanding Key"]
print(json.dumps(collections.Counter(world.locations[name].vanilla for name in names)))
"""


@needs_clone
def test_the_starting_keys_are_all_a_dungeon_has(copy):
    """Clawshot's count of each dungeon's own keys, which its notes find equal to the locks."""
    command = [*ss._base_command(copy)[:-2], "-c", KEY_COUNT]
    done = subprocess.run(command, cwd=copy, env=ss._env(copy), capture_output=True, text=True, check=False)
    assert done.returncode == 0, done.stderr[-2000:]
    counts = json.loads(done.stdout)
    locks = ss.load_preset()["start_keys"]["locks"]
    assert locks == {dungeon: counts[f"Small Key ({dungeon})"] for dungeon in locks}

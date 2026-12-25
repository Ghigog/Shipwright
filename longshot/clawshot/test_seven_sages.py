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
NINE = [
    "Song from Saria",
    "GC Darunias Joy",
    "Sheik in Forest",
    "Sheik in Crater",
    "Sheik in Kakariko",
    "Sheik at Temple",
    "Sheik at Colossus",
    "Sheik in Ice Cavern",
    "ToT Light Arrows Cutscene",
]
SAGES = ["rauru", "saria", "darunia", "ruto", "impa", "nabooru", "zelda"]
CLONE = os.environ.get("CLAWSHOT_DIR") or os.environ.get("CLAWSHOT_CLONE")
needs_clone = pytest.mark.skipif(not CLONE, reason="set CLAWSHOT_DIR to a Clawshot checkout")


def _args(sage: str, seed: str = "abc", forest_ok: bool | None = True) -> list[str]:
    args, _ = ss.build_args(sage, seed, Path("/tmp/out-test"), None, forest_open_ok=forest_ok)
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
    assert _value_after(args, "--exclude-locations") == NINE
    assert _value_after(args, "--forest") == ["open"]


def test_forest_open_only_when_clawshot_lists_it():
    assert "--forest" not in _args("impa", forest_ok=False)
    assert "--forest" in _args("impa", forest_ok=True)


def test_nothing_undoes_the_forced_options():
    for sage in SAGES:
        args = _args(sage)
        assert "--skip" not in args
        assert "--songs" in args and args[args.index("--songs") + 1] != "song"
        assert _value_after(args, "--forest") != ["closed"]
        assert all(name in _value_after(args, "--exclude-locations") for name in NINE)


def test_the_wrapper_has_no_way_to_turn_a_forced_option_off():
    with pytest.raises(SystemExit):
        ss.main(["--sage", "impa", "--seed", "1", "--out", "/tmp/x", "--songs", "song"])
    with pytest.raises(SystemExit):
        ss.main(["--sage", "impa", "--seed", "1", "--out", "/tmp/x", "--forest", "closed"])


def test_unknown_sage_is_refused():
    with pytest.raises(ss.OverlayError):
        ss.build_args("mido", "1", Path("/tmp/x"), None)


def test_kit_is_passed_and_the_rest_is_reported():
    impa_kit, impa_missing = ss.kit_report(ss.load_sages()["impa"])
    assert impa_kit == ["Hookshot", "Magic Meter (Single)"]
    assert {item["item"] for item in impa_missing} == {"Bunny Hood", "Lens of Truth"}
    args = _args("impa")
    assert _value_after(args, "--starting-items") == impa_kit


def test_every_sage_lists_each_original_kit_item_once():
    # Each sage's kit in the original (savefile.cpp), in Clawshot's names. Passed + not passed must cover it.
    original = {
        "rauru": 5, "saria": 5, "darunia": 4, "ruto": 3, "impa": 4, "nabooru": 3, "zelda": 6,
    }
    sages = ss.load_sages()
    for key, count in original.items():
        passed, missing = ss.kit_report(sages[key])
        assert len(passed) + len(missing) == count, key
        assert len(set(passed)) == len(passed), key


def test_a_seed_text_gives_the_same_number_every_time():
    assert ss.seed_number("abc") == ss.seed_number("abc")
    assert ss.seed_number("abc") != ss.seed_number("abd")
    assert ss.seed_number("42") == 42


def test_dry_run_prints_the_command_and_the_kit(capsys):
    code = ss.main(["--sage", "zelda", "--seed", "7", "--out", "/tmp/x", "--dry-run"])
    out = capsys.readouterr().out
    assert code == 0
    assert "command:" in out and "--songs anywhere" in out
    assert "Ocarina of Time" in out and "kit passed to Clawshot" in out


def test_running_without_romfs_fails_clearly(tmp_path, monkeypatch, capsys):
    monkeypatch.delenv("OOT_ROMFS", raising=False)
    monkeypatch.setattr(ss, "probe_forest_open", lambda clawshot: None)
    code = ss.main(["--sage", "zelda", "--seed", "7", "--out", str(tmp_path / "o"), "--clawshot", str(tmp_path)])
    assert code == 2
    assert "romfs" in capsys.readouterr().err


def test_preset_file_matches_the_wrapper_forced_list():
    preset = tomllib.loads((HERE / "preset.toml").read_text(encoding="utf-8"))
    assert preset["forced"]["exclude_locations"] == NINE
    assert preset["forced"]["songs"] == "anywhere"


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
    missing = [name for name in NINE if name not in names]
    assert not missing, missing


@needs_clone
def test_the_kit_names_are_clawshot_starting_items():
    code = (
        "import sys; sys.path.insert(0, sys.argv[1]);"
        "from clawshot.generate import starting; print('\\n'.join(starting.CHOICES))"
    )
    done = subprocess.run(
        [sys.executable, "-c", code, str(Path(CLONE) / "src")],
        capture_output=True, text=True, env={**os.environ, "PYTHONPATH": str(Path(CLONE) / "src")}, check=False,
    )
    if done.returncode != 0:
        pytest.skip(f"Clawshot needs its dependencies to import: {done.stderr.strip().splitlines()[-1:]}")
    choices = set(done.stdout.split("\n"))
    for key, sage in ss.load_sages().items():
        unknown = [item for item in sage["kit"] if item not in choices]
        assert not unknown, (key, unknown)


@needs_clone
def test_the_real_help_lists_forest_open():
    assert ss.probe_forest_open(Path(CLONE)) is True


@needs_clone
def test_the_real_help_has_every_option_the_wrapper_passes():
    text = ss._help_text(Path(CLONE))
    for flag in ["--songs", "--exclude-locations", "--forest", "--shuffle", "--dungeon-items", "--door-of-time",
                 "--shop-slots", "--shop-prices", "--scrub-prices", "--scrub-price", "--big-poe-count",
                 "--gerudo-fortress", "--shuffle-master-sword", "--starting-full-wallet", "--logic",
                 "--starting-items"]:
        assert flag in text, flag

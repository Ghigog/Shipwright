"""Build a Seven Sages seed with Clawshot's own command line.

    python seven_sages.py --sage impa --seed abc --out DIR [--clawshot PATH] [--romfs DUMP] [--logic-only | --dry-run]
    python seven_sages.py ... --beside MOD                    # also merge in what OoT Character Select changes
    python seven_sages.py --merge-seed SEED --out DIR ... --beside MOD         # the same for a seed already made

Clawshot runs from a temporary copy with patches/*.patch applied; your checkout is never written to.
The seed is filled and proven from the sage's own age, home and kit (sages.toml, patches/0004). Kit items Clawshot has
no start for are given by the Seven Sages mod; what the logic does not count on is printed, never dropped silently.
The forced options (songs anywhere, the nine excluded checks, open forest) come from preset.toml and cannot be
changed here. Python standard library only; Clawshot itself needs its own dependencies (see README.md).
"""

import argparse
import contextlib
import hashlib
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
import tomllib
from pathlib import Path

HERE = Path(__file__).resolve().parent
SAGES_FILE = HERE / "sages.toml"
PRESET_FILE = HERE / "preset.toml"
UPSTREAM_FILE = HERE / "UPSTREAM"
PATCH_DIR = HERE / "patches"
LOGIC_ONLY = HERE / "logic_only.py"
MERGE = HERE / "merge_beside.py"
MODULE = "clawshot"
START_ENV = "CLAWSHOT_SAGE_START"


class OverlayError(RuntimeError):
    pass


def load_sages(path: Path = SAGES_FILE) -> dict:
    with path.open("rb") as f:
        return tomllib.load(f)


def load_preset(path: Path = PRESET_FILE) -> dict:
    with path.open("rb") as f:
        return tomllib.load(f)


def seed_number(text: str) -> int:
    """A whole number is taken as is; any other text maps to a fixed number (same text, same seed)."""
    if text.isdigit():
        return int(text)
    digest = hashlib.sha256(text.encode("utf-8")).digest()
    return int.from_bytes(digest[:4], "big")


def pinned_commit() -> str:
    return re.search(r"^commit = (\S+)$", UPSTREAM_FILE.read_text(encoding="utf-8"), re.M).group(1)


@contextlib.contextmanager
def patched_copy(clawshot: Path):
    """A temporary copy of the checkout with our patches applied. The checkout itself is only read."""
    if not (clawshot / "src" / MODULE).is_dir():
        raise OverlayError(f"{clawshot} is not a Clawshot checkout (no src/{MODULE})")
    with tempfile.TemporaryDirectory(prefix="seven-sages-") as tmp:
        copy = Path(tmp) / MODULE
        shutil.copytree(clawshot, copy, ignore=shutil.ignore_patterns(".git", ".venv", "__pycache__", ".pytest_cache"))
        # Without the ceiling, `git apply` inside some outer repository would skip the files and report success.
        env = {**os.environ, "GIT_CEILING_DIRECTORIES": str(Path(tmp).resolve())}
        for patch in sorted(PATCH_DIR.glob("*.patch")):
            try:
                done = subprocess.run(
                    ["git", "apply", str(patch)], cwd=copy, env=env, capture_output=True, text=True, check=False
                )
            except FileNotFoundError as e:
                raise OverlayError("git is needed to apply patches/*.patch") from e
            if done.returncode != 0:
                raise OverlayError(
                    f"{patch.name} does not apply to {clawshot} (made for commit {pinned_commit()}):\n"
                    + done.stderr.strip()
                )
        yield copy


def start_keys(preset: dict) -> dict[str, int]:
    """Dungeon -> the small keys a new save starts with; empty when the preset's switch is off."""
    keys = preset["start_keys"]
    return dict(keys["locks"]) if keys["enabled"] else {}


def sage_start(sage_key: str, sage: dict, preset: dict) -> dict:
    """What patches/0004 and 0006 read: whose seed it is, and where, when and with what beyond ``kit`` the sage begins."""
    return {
        "sage": sage_key,
        "age": sage["age"],
        "region": sage["region"],
        "mod_items": [*sage["mod_items"], *preset["forced"]["mod_items"]],
        "start_keys": start_keys(preset),
    }


def probe_forest_open(clawshot: Path | None) -> bool | None:
    """True if this Clawshot lists ``--forest open``; None when no Clawshot folder was given to ask."""
    if clawshot is None:
        return None
    text = _help_text(clawshot)
    match = re.search(r"--forest\s*\{([^}]*)\}", text)
    if match is None:
        return False
    return "open" in [choice.strip() for choice in match.group(1).split(",")]


def _help_text(clawshot: Path) -> str:
    cmd = _base_command(clawshot) + ["--help"]
    done = subprocess.run(cmd, cwd=clawshot, capture_output=True, text=True, env=_env(clawshot), check=False)
    if done.returncode != 0:
        raise OverlayError(f"Clawshot --help failed in {clawshot}:\n{done.stderr.strip()}")
    return done.stdout


def chest_first() -> bool:
    """patches/0002, on for a Seven Sages seed. CLAWSHOT_CHEST_FIRST=0 gives the stock fill."""
    return os.environ.get("CLAWSHOT_CHEST_FIRST") != "0"


def _env(clawshot: Path, start: Path | None = None) -> dict:
    env = dict(os.environ)
    env.pop(START_ENV, None)
    if start is not None:
        env[START_ENV] = str(start)
    env["CLAWSHOT_CHEST_FIRST"] = "1" if chest_first() else "0"
    env["PYTHONPATH"] = str(clawshot / "src") + os.pathsep + env.get("PYTHONPATH", "")
    return env


def _base_command(clawshot: Path) -> list[str]:
    """Run Clawshot with uv when it is installed (its own dependencies), else with this Python."""
    if shutil.which("uv") and (clawshot / "pyproject.toml").exists():
        return ["uv", "run", "--project", str(clawshot), "python", "-m", MODULE]
    return [sys.executable, "-m", MODULE]


def build_args(
    sage_key: str,
    seed_text: str,
    out: Path,
    romfs: Path | None,
    *,
    sages: dict | None = None,
    preset: dict | None = None,
    forest_open_ok: bool | None = True,
) -> tuple[list[str], dict]:
    """The Clawshot argument list for one sage, and the sage's kit report.

    ``forest_open_ok`` is whether this Clawshot has ``--forest open`` (None = not probed; assumed yes).
    """
    sages = sages if sages is not None else load_sages()
    preset = preset if preset is not None else load_preset()
    if sage_key not in sages:
        raise OverlayError(f"unknown sage {sage_key!r}; choose one of {sorted(sages)}")
    sage = sages[sage_key]
    forced = preset["forced"]
    options = preset["options"]
    kit = list(sage["kit"])
    seed = seed_number(seed_text)

    args = ["--seed", str(seed), "--out", str(out)]
    if romfs is not None:
        args[0:0] = ["--romfs", str(romfs)]
    args += ["--skip", *preset["skips"]["fast_start"]]
    args += [f"--skip-{name}" for name in preset["skips"]["switches"]]
    args += ["--songs", forced["songs"]]
    args += ["--exclude-locations", *forced["exclude_locations"]]
    if forest_open_ok is not False:
        args += ["--forest", forced["forest"]]
    args += ["--shuffle", *options["shuffle"]]
    args += ["--dungeon-items", options["dungeon_items"]]
    args += ["--door-of-time", options["door_of_time"]]
    args += ["--shop-slots", str(options["shop_slots"]), "--shop-prices", options["shop_prices"]]
    args += ["--scrub-prices", options["scrub_prices"], "--scrub-price", str(options["scrub_price"])]
    args += ["--big-poe-count", str(options["big_poe_count"])]
    args += ["--gerudo-fortress", options["gerudo_fortress"]]
    if options["shuffle_master_sword"]:
        args += ["--shuffle-master-sword"]
    if options["starting_full_wallet"]:
        args += ["--starting-full-wallet"]
    for name, value in preset["logic"].items():
        args += ["--logic", f"{name}={json.dumps(value)}"]
    args += ["--starting-items", *kit]

    report = {
        "sage": sage["name"],
        "age": sage["age"],
        "home": sage["home"],
        "start_region": sage["region"],
        "seed_text": seed_text,
        "seed": seed,
        "chest_first": chest_first(),
        "kit_from_seed": kit,
        "start_keys": start_keys(preset),
        "kit_from_mod": [*sage["mod_items"], *forced["mod_items"]],
        "kit_not_counted": [dict(item) for item in sage["uncounted"]],
    }
    return args, report


def print_kit(report: dict, stream=None) -> None:
    stream = stream or sys.stdout
    print(f"sage: {report['sage']} (age {report['age']}, home {report['home']})", file=stream)
    print(f"kit the seed gives: {', '.join(report['kit_from_seed']) or 'none'}", file=stream)
    if report["kit_from_mod"]:
        print(f"kit the Seven Sages mod gives: {', '.join(report['kit_from_mod'])}", file=stream)
    if report["start_keys"]:
        keys = ", ".join(f"{dungeon} {count}" for dungeon, count in report["start_keys"].items())
        print(f"small keys from the start: {keys}", file=stream)
    for item in report["kit_not_counted"]:
        print(f"never relied on: {item['item']} ({item['reason']})", file=stream)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--sage", help="rauru, saria, darunia, ruto, impa, nabooru or zelda")
    parser.add_argument("--seed", help="a number, or any text (the same text gives the same seed)")
    parser.add_argument("--out", required=True, type=Path, help="the output folder (empty or absent)")
    parser.add_argument("--clawshot", type=Path, default=None, help="a Clawshot checkout (default: $CLAWSHOT_DIR)")
    parser.add_argument("--romfs", type=Path, default=None, help="your romfs or dump folder (default: $OOT_ROMFS)")
    parser.add_argument("--beside", type=Path, default=None, metavar="MOD",
                        help="the folder of a mod to play the seed with (OoT Character Select); it is only read")
    parser.add_argument("--merge-seed", type=Path, default=None, metavar="SEED",
                        help="with --beside: copy this finished seed to --out and merge that, instead of making one")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="print the command and the kit report; run nothing")
    mode.add_argument(
        "--logic-only", action="store_true", help="fill and check without game files: spoiler only, no mod"
    )
    args = parser.parse_args(argv)
    if args.merge_seed is not None:
        if args.beside is None or args.sage or args.seed or args.dry_run or args.logic_only:
            parser.error("--merge-seed goes with --beside, and without --sage, --seed, --dry-run or --logic-only")
    elif not args.sage or not args.seed:
        parser.error("--sage and --seed are needed to make a seed")
    if args.beside is not None and (args.dry_run or args.logic_only):
        parser.error("--beside changes a real seed's files, so it does not go with --dry-run or --logic-only")

    clawshot = args.clawshot or (Path(os.environ["CLAWSHOT_DIR"]) if os.environ.get("CLAWSHOT_DIR") else None)
    romfs = args.romfs or (Path(os.environ["OOT_ROMFS"]) if os.environ.get("OOT_ROMFS") else None)
    # Clawshot runs from another folder, so relative paths must be settled here.
    out = args.out.resolve()
    romfs = romfs.resolve() if romfs is not None else None
    if args.beside is not None and not (args.beside / "romfs").is_dir():
        print(f"error: --beside: no romfs folder in {args.beside}", file=sys.stderr)
        return 2
    if not args.dry_run:
        if clawshot is None:
            print("error: give --clawshot PATH (or $CLAWSHOT_DIR) to run Clawshot", file=sys.stderr)
            return 2
        if romfs is None and not args.logic_only:
            print("error: generation needs your romfs: give --romfs DUMP (or $OOT_ROMFS), or use --logic-only",
                  file=sys.stderr)
            return 2
    try:
        if clawshot is None:
            return _run(args, None, romfs, out)
        with patched_copy(clawshot.resolve()) as copy:
            if args.merge_seed is not None:
                return merge_seed(args.merge_seed.resolve(), args.beside.resolve(), copy, romfs, out)
            return _run(args, copy, romfs, out)
    except (OverlayError, KeyError) as e:
        print(f"error: {e}", file=sys.stderr)
        return 2


def merge_beside(seed_dir: Path, mod: Path, clawshot: Path, romfs: Path) -> int:
    """Merge ``mod`` into the finished seed ``seed_dir``, inside Clawshot (merge_beside.py)."""
    command = [*_base_command(clawshot)[:-2], str(MERGE)]
    command += ["--romfs", str(romfs), "--seed-dir", str(seed_dir), "--beside", str(mod)]
    return subprocess.run(command, cwd=clawshot, env=_env(clawshot), check=False).returncode


def merge_seed(seed: Path, mod: Path, clawshot: Path, romfs: Path, out: Path) -> int:
    if not (seed / "romfs").is_dir():
        raise OverlayError(f"--merge-seed: no romfs folder in {seed}")
    if out.exists() and any(out.iterdir()):
        raise OverlayError(f"--out must be empty or absent: {out}")
    if out.is_relative_to(seed) or out.is_relative_to(mod):
        raise OverlayError("--out must be outside the seed and the other mod")
    shutil.copytree(seed, out, dirs_exist_ok=True)
    code = merge_beside(out, mod, clawshot, romfs)
    if code != 0:
        shutil.rmtree(out)  # our own copy, so an unmerged one is never mistaken for a merged one
    return code


def _run(args: argparse.Namespace, clawshot: Path | None, romfs: Path | None, out: Path) -> int:
    """Build the command and run it. ``clawshot`` is the patched copy, or None for a dry run without a checkout."""
    forest_ok = probe_forest_open(clawshot)
    if forest_ok is False:
        print("note: this Clawshot does not list --forest open; Mido is not set aside (ticket 60)", file=sys.stderr)
    cmd_args, report = build_args(
        args.sage, args.seed, out, None if args.logic_only else romfs,
        forest_open_ok=forest_ok if forest_ok is not None else True,
    )
    print_kit(report)
    base = _base_command(clawshot) if clawshot is not None else [sys.executable, "-m", MODULE]
    if args.logic_only:
        base = base[:-2] + [str(LOGIC_ONLY)]
    command = base + cmd_args
    print("command: " + shlex.join(command), flush=True)
    if args.dry_run:
        return 0

    # In the temporary copy, so it goes when the run is over.
    start = clawshot / "sage_start.json"
    start.write_text(json.dumps(sage_start(args.sage, load_sages()[args.sage], load_preset())), encoding="utf-8")
    done = subprocess.run(command, cwd=clawshot, env=_env(clawshot, start), check=False)
    if done.returncode != 0:
        print(f"error: Clawshot exited with {done.returncode}; no sage report written", file=sys.stderr)
        return done.returncode
    report["logic_only"] = args.logic_only
    (out / "seven_sages.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {out / 'seven_sages.json'}")
    if args.beside is not None and (code := merge_beside(out, args.beside.resolve(), clawshot, romfs)) != 0:
        print(f"error: the seed in {out} is NOT merged with {args.beside.name}; don't play them together",
              file=sys.stderr)
        return code
    return 0


if __name__ == "__main__":
    sys.exit(main())

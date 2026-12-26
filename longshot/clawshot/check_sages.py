"""Make many seeds for every sage and say whether each can be finished. No game files needed.

    python check_sages.py --seeds 20 [--first 1] [--sages impa rauru] [--jobs 4] [--clawshot PATH]

Each seed is made as the sage really starts (own age, home and kit) and then finished twice: by Clawshot's search and by
replay.py's plain walk, which must take exactly the same items. About 15 seconds a seed on one core.
"""

import argparse
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import seven_sages

HERE = Path(__file__).resolve().parent


def one(sage: str, seed: int, clawshot: str) -> tuple[str, int, str]:
    """The sage, the seed and what went wrong (empty when nothing did)."""
    with tempfile.TemporaryDirectory(prefix="sage-check-") as tmp:
        done = subprocess.run(
            [sys.executable, str(HERE / "seven_sages.py"), "--sage", sage, "--seed", str(seed), "--logic-only",
             "--clawshot", clawshot, "--out", str(Path(tmp) / "seed")],
            capture_output=True, text=True, check=False,
        )
    if done.returncode == 0:
        return sage, seed, ""
    lines = [line for line in done.stderr.splitlines() if "rror" in line]
    return sage, seed, lines[0] if lines else f"exit {done.returncode}"


def main(argv: list[str] | None = None) -> int:
    sages = list(seven_sages.load_sages())
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--seeds", type=int, default=5, help="how many seeds for each sage")
    parser.add_argument("--first", type=int, default=1, help="the first seed number")
    parser.add_argument("--sages", nargs="+", choices=sages, default=sages)
    parser.add_argument("--jobs", type=int, default=os.cpu_count() or 1)
    parser.add_argument("--clawshot", default=os.environ.get("CLAWSHOT_DIR"))
    args = parser.parse_args(argv)
    if not args.clawshot:
        parser.error("give --clawshot PATH (or $CLAWSHOT_DIR)")
    work = [(sage, seed) for seed in range(args.first, args.first + args.seeds) for sage in args.sages]
    bad: dict[str, int] = dict.fromkeys(args.sages, 0)
    with ThreadPoolExecutor(args.jobs) as pool:
        for sage, seed, problem in pool.map(lambda job: one(*job, args.clawshot), work):
            if problem:
                bad[sage] += 1
                print(f"{sage} seed {seed}: {problem}", flush=True)
    for sage, count in bad.items():
        print(f"{sage}: {args.seeds - count} of {args.seeds} seeds can be finished")
    return 1 if any(bad.values()) else 0


if __name__ == "__main__":
    sys.exit(main())

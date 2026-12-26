"""A second, plain check that a seed can be finished, written apart from Clawshot's own search.

It walks the finished seed over and over from the sage's home: go through every way that is open, take every item in
reach, until nothing is new. It shares Clawshot's rules (what a door asks for) but none of its bookkeeping, and it reads
the start from the wrapper's own file, so a mistake in either the search or patches/0004 shows up as a difference.
"""

AGES = ("child", "adult")
SPAWNS = {"child": "Child Spawn", "adult": "Adult Spawn"}
DAY, NIGHT = 1, 2


class ReplayError(RuntimeError):
    pass


def walk(result, start) -> tuple[bool, set[str], dict[str, set[tuple[str, int]]]]:
    """Whether the goal is met, the locations taken, and the regions reached by age and time of day."""
    world = result.world
    counts: dict[str, int] = {}

    def take(item: str) -> None:
        if item in counted_by_copies:
            return
        counts[item] = counts.get(item, 0) + 1
        alias = world.items[item].alias if item in world.items else None
        if alias:
            counts[alias[0]] = counts.get(alias[0], 0) + alias[1]

    # An upgrade's level comes from its copies alone, even when a plain item has the level's name (Clawshot's rule).
    counted_by_copies = set(world.progressive.values()) - set(world.progressive)
    for item in world.start_items:
        take(item)
    reached = {age: set() for age in AGES}
    # The sage stands at home and nowhere else. The abstract root only leads on to the songs' warps.
    reached[start.age] |= {(start.region, DAY), (start.region, NIGHT)}
    for age in AGES:
        reached[age] |= {(world.start, DAY), (world.start, NIGHT)}
    taken: set[str] = set()
    events: set[str] = set()

    def passes(region: str, rule) -> bool:
        return any(rule.fn(counts, age, tod) for age in AGES for tod in (DAY, NIGHT) if (region, tod) in reached[age])

    changed = True
    while changed:
        changed = False
        for age in AGES:
            if age != start.age and not counts.get("Time Travel"):
                continue  # whatever the world says, the sage is only one age until they have changed it
            for name, tod in list(reached[age]):
                if name == SPAWNS[start.age]:
                    continue  # home is given above, so a wrong way out of the native spawn can't help
                for way in world.regions[name].exits:
                    target = world.regions.get(way.target)
                    if target is None or not way.rule.fn(counts, age, tod):
                        continue
                    times = DAY | NIGHT if target.time_passes else (target.provides_time or tod)
                    for bit in (DAY, NIGHT):
                        if times & bit and (target.name, bit) not in reached[age]:
                            reached[age].add((target.name, bit))
                            changed = True
        for event in world.events:
            if event.name not in events and passes(event.region, event.rule):
                events.add(event.name)
                counts[event.name] = max(1, counts.get(event.name, 0))
                changed = True
        for name, item in result.placements.items():
            if name in taken:
                continue
            place = world.locations[name]
            bought = world.shop_item_rules.get(item) if place.type == "Shop" else None
            if any(
                place.rule.fn(counts, age, tod) and (bought is None or bought.fn(counts, age, tod))
                for age in AGES
                for tod in (DAY, NIGHT)
                if (place.region, tod) in reached[age]
            ):
                taken.add(name)
                take(item)
                changed = True
    return bool(world.goal(counts, None, world.start_tod)), taken, reached


def check(result, start) -> None:
    won, taken, _ = walk(result, start)
    if not won:
        raise ReplayError(f"the replay from {start.region} as {start.age} cannot finish; it took {len(taken)} items")
    searched = {name for sphere in result.spheres for name in sphere}
    if taken != searched:
        raise ReplayError(f"the replay and Clawshot's search differ on {sorted(taken ^ searched)[:10]}")

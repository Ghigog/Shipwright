// Seven Sages for Longshot. Each feature is a module of its own with a start(), and works without the others.
import * as dinsFire from "./items/dins-fire.ts";
import * as explain from "./items/explain.ts";
import * as hammer from "./items/hammer.ts";
import * as setup from "./sages/setup.ts";
import * as bolero from "./songs/bolero.ts";
import * as epona from "./songs/epona.ts";
import * as lullaby from "./songs/lullaby.ts";
import * as minuet from "./songs/minuet.ts";
import * as prelude from "./songs/prelude.ts";
import * as requiem from "./songs/requiem.ts";
import * as serenade from "./songs/serenade.ts";
import * as storms from "./songs/storms.ts";
import * as sunHearts from "./songs/sun-hearts.ts";
import * as time from "./songs/time.ts";

for (const feature of [
  setup, storms, sunHearts, lullaby, epona, time, minuet, bolero, serenade, requiem, prelude, hammer, dinsFire, explain,
]) feature.start();

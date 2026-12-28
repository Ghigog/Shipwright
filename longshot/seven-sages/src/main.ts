// Seven Sages for Longshot. Each feature is a module of its own with a start(), and works without the others.
import * as cutscenes from "./core/cutscenes.ts";
import * as openWays from "./core/open-ways.ts";
import * as arrows from "./items/arrows.ts";
import * as bombchu from "./items/bombchu.ts";
import * as boots from "./items/boots.ts";
import * as dekuShield from "./items/deku-shield.ts";
import * as dinsFire from "./items/dins-fire.ts";
import * as explain from "./items/explain.ts";
import * as farore from "./items/farore.ts";
import * as hammer from "./items/hammer.ts";
import * as hazards from "./items/hazards.ts";
import * as keaton from "./items/keaton.ts";
import * as mirrorShield from "./items/mirror-shield.ts";
import * as thrown from "./items/thrown.ts";
import * as undead from "./items/undead.ts";
import * as absent from "./sages/absent.ts";
import * as carry from "./sages/carry.ts";
import * as character from "./sages/character.ts";
import * as colours from "./sages/colours.ts";
import * as coming from "./sages/coming.ts";
import * as cover from "./sages/cover.ts";
import * as gear from "./sages/gear.ts";
import * as select from "./sages/select.ts";
import * as setup from "./sages/setup.ts";
import * as bolero from "./songs/bolero.ts";
import * as climbLog from "./songs/climb-log.ts";
import * as epona from "./songs/epona.ts";
import * as lullaby from "./songs/lullaby.ts";
import * as minuet from "./songs/minuet.ts";
import * as nocturne from "./songs/nocturne.ts";
import * as prelude from "./songs/prelude.ts";
import * as requiem from "./songs/requiem.ts";
import * as saria from "./songs/saria.ts";
import * as serenade from "./songs/serenade.ts";
import * as storms from "./songs/storms.ts";
import * as sunHearts from "./songs/sun-hearts.ts";
import * as time from "./songs/time.ts";
import * as testCarry from "./testing/carry-log.ts";
import * as testKeys from "./testing/keys.ts";

for (const feature of [
  cutscenes,
  openWays,
  absent,
  carry,
  character,
  colours,
  coming,
  cover,
  gear,
  select,
  setup,
  bolero,
  climbLog,
  epona,
  lullaby,
  minuet,
  nocturne,
  prelude,
  requiem,
  saria,
  serenade,
  storms,
  sunHearts,
  time,
  testCarry,
  testKeys,
  arrows,
  bombchu,
  boots,
  dekuShield,
  dinsFire,
  explain,
  farore,
  hammer,
  hazards,
  keaton,
  mirrorShield,
  thrown,
  undead,
]) feature.start();

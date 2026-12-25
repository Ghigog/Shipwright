// Zelda's Lullaby: enemies sleep (#28).
import player from "longshot/player";
import { enemiesNear, holder, ring } from "../core/area.ts";
import { onFreeSong } from "../core/songs.ts";

/** Seconds the enemies stay still (SevenSagesZeldasLullaby.cpp: 20 * 15 frames). */
const SECONDS = 15;
/**
 * Metres. The original stuns every enemy loaded in the room, with no radius (SevenSagesRoomAoe.h), so this is a
 * stand-in for "the room": unconfirmed, chosen by hand.
 */
const REACH = 20;
const RING = "#9fd8ff";

export function start(): void {
  const sleep = holder();
  onFreeSong("zeldasLullaby", () => {
    const at = player.state()?.position;
    if (!at) return;
    sleep.hold(enemiesNear(at, REACH), SECONDS);
    ring(at, REACH, RING);
  });
}

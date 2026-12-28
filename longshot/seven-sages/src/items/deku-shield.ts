// Deku Shield carries fire (#50). Nothing is built yet: no part of it can be done with this API, so start() does nothing.
//
// - Not burning up: the shield's loss to fire is an equipment change with no reason given, and actors.damaged names fire
//   only for Din's Fire ("fire": Din's Fire), not for Link burning on the ground. A restore would be a guess, a frame late.
// - Showing a flame: no bone of Link's is named for the shield's hand, so a flame could only float beside him. Not the shield's.
// - Lighting things: actors.light "lights a bomb's fuse ... whatever else the game lets catch fire this way", and torches are
//   not confirmed among those. Webs are not named by the API either.
// - Swimming puts it out: nothing to put out, since the flame is not built.
export function start(): void {}

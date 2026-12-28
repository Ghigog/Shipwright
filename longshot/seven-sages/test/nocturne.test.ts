import type { Tests } from "longshot/testing";

// Nocturne of Shadow has no effect yet (#37): nothing in the API makes guards ignore Link.
const NOT_BUILT = "Nocturne of Shadow is not built yet (#37): no way to make guards ignore Link in the API";

export default {
  "Declining the warp: castle and Gerudo guards ignore Link for 20 seconds (not built)": { skip: NOT_BUILT, run: async () => {} },
} satisfies Tests;

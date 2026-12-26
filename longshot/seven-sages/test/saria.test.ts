import type { Tests } from "longshot/testing";

// Saria's Song has no effect yet (#31): the climb is not possible with this API, and the replacement is not chosen.
const NOT_BUILT = "Saria's Song is not built yet (#31): no climbing in the API, replacement not chosen";

export default {
  "Saria's Song: the climb works for 20 seconds (not built)": { skip: NOT_BUILT, run: async () => {} },
} satisfies Tests;

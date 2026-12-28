import type { Tests } from "longshot/testing";

// Farore's Wind outside dungeons (#44): a cast cannot be told apart from the API yet.
const NOT_BUILT = "Farore's Wind anywhere is not built (#44): a cast cannot be told apart from the API";

export default {
  "Farore's Wind sets and returns to a point in the overworld (not built)": { skip: NOT_BUILT, run: async () => {} },
} satisfies Tests;

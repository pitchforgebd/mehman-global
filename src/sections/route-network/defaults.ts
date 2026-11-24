import type { z } from "zod";

import type { routeNetworkSchema } from "@/sections/route-network/schema";

export const routeNetworkDefaults: z.input<typeof routeNetworkSchema> = {
  origin: { code: "DAC", city: "Dhaka" },
  corridors: [
    {
      country: "Country",
      code: "XXX",
      cities: ["City"],
      trades: "The trades deployed on this corridor",
    },
  ],
};

import type { z } from "zod";

import type { heroSliderSchema } from "@/sections/hero-slider/schema";

export const heroSliderDefaults: z.input<typeof heroSliderSchema> = {
  slides: [
    {
      routeFrom: "DAC",
      routeTo: "RUH",
      title: "Headline for the first slide",
      intro: "One sentence saying what this company does and for whom.",
      image: "/img/hero-construction.jpg",
      ctas: [{ kind: "popup", popup: "job-order", label: "Submit a job demand", style: "primary" }],
      badges: [{ label: "Licence", value: "RL-2337" }],
    },
  ],
  autoplaySeconds: 8,
};

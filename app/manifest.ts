import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TrainBondhu — Train Information",
    short_name: "TrainBondhu",
    description: "Train schedules, stations, routes and verified live train information.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7faf8",
    theme_color: "#087b58",
    lang: "bn-BD",
    dir: "ltr",
    categories: ["travel", "navigation", "utilities"],
  };
}

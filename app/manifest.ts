import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Faith Chapel Welfare",
    short_name: "Faith Chapel",
    description: "Welfare contributions and member care.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7f3",
    theme_color: "#2f6847",
    icons: [
      { src: "/icon.svg", sizes: "64x64", type: "image/svg+xml", purpose: "any" },
      { src: "/LIC-logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
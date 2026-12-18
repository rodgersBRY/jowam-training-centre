import { ImageResponse } from "next/og";
import { site } from "@/lib/data/site";

export const alt = "Barista and Coffee Roasting Courses in Nairobi";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#241b15",
          color: "#faf6f0",
          padding: 72,
          borderLeft: "20px solid #ed4523",
        }}
      >
        <div style={{ fontSize: 34, color: "#ed4523", fontWeight: 700 }}>
          {site.name}
        </div>
        <div
          style={{
            fontSize: 84,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -2,
          }}
        >
          Barista and Coffee Roasting Courses in Nairobi
        </div>
        <div style={{ fontSize: 36, color: "#f1e9df" }}>
          NITA certified training centre
        </div>
      </div>
    ),
    size,
  );
}

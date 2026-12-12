import "./sunset-backdrop.css";

// Sunset → dusk → night, then back to the start.
const SCENES = ["bay-sunset", "ocean-drive", "neon-boulevard", "beach-night"];

/**
 * Sunset theme background: Miami-style scenes that slowly cross-fade into one
 * another, each drifting in with a gentle zoom. CSS-only animation; with
 * reduced motion it shows the first scene, still.
 */
export function SunsetBackdrop() {
  return (
    <div className="sunset-backdrop" aria-hidden="true">
      {SCENES.map((name, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- decorative, CSS-animated layers
        <img
          key={name}
          className="sunset-backdrop-scene"
          style={{ "--scene": i } as React.CSSProperties}
          src={`/sunset/${name}-1920.webp`}
          srcSet={`/sunset/${name}-960.webp 960w, /sunset/${name}-1920.webp 1920w`}
          sizes="100vw"
          alt=""
          decoding="async"
          fetchPriority={i === 0 ? "high" : "low"}
        />
      ))}
      <div className="sunset-backdrop-shade" />
    </div>
  );
}

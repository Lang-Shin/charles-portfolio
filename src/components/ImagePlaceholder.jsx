// Renders a real image when `src` is set; otherwise a static, clearly-labelled
// placeholder. Same box either way, so swapping in content causes no layout shift.
export default function ImagePlaceholder({ src, alt = "", label = "Image placeholder", className = "" }) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }
  return (
    <div
      role="img"
      aria-label={label}
      className={`flex h-full w-full flex-col items-center justify-center gap-2 text-ink/80 ${className}`}
      style={{
        background:
          "linear-gradient(135deg, rgba(97,217,233,0.16), rgba(14,19,36,0.9) 60%, rgba(97, 217, 233, 0.09))",
      }}
    >
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="M21 16l-5-5-8 8" />
      </svg>
      <span className="text-xs font-medium">{label}</span>
    </div>
  );
}

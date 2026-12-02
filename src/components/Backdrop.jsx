// Slow-drifting colour glows behind the whole page (styles: .backdrop in index.css).
export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}

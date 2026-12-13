export function EditorialImageCard({
  src,
  alt,
  eyebrow,
  caption,
  aspect = '16 / 9',
}: {
  src: string;
  alt: string;
  eyebrow?: string;
  caption?: string;
  aspect?: string;
}) {
  return (
    <figure className="editorial-image-card">
      <div className="editorial-image-frame" style={{ aspectRatio: aspect }}>
        <img src={src} alt={alt} loading="lazy" decoding="async" />
        <div className="editorial-image-overlay" aria-hidden="true" />
      </div>
      {(eyebrow || caption) && (
        <figcaption className="editorial-image-caption">
          {eyebrow && <span className="overline">{eyebrow}</span>}
          {caption && <p>{caption}</p>}
        </figcaption>
      )}
    </figure>
  );
}

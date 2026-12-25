import Container from "../layout/Container";

const photos = [
  {
    src: "/gallery/bizora-1.jpg",
    alt: "Retail store owner billing customers and checking stock on Bizora POS",
  },
  {
    src: "/gallery/bizora-2.jpg",
    alt: "Back-office accounting desk with barcode scanner and stock ledger",
  },
  {
    src: "/gallery/bizora-3.jpg",
    alt: "Organized multi-branch wholesale and retail store stockroom",
  },
];

export default function Gallery() {
  return (
    <section id="gallery" className="scroll-mt-16 py-16 sm:py-20">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">
            In Action
          </p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
            Built for daily retail &amp; wholesale operations
          </h2>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => (
            <img
              key={photo.src}
              src={photo.src}
              alt={photo.alt}
              width="600"
              height="400"
              loading="lazy"
              decoding="async"
              className="aspect-3/2 w-full rounded-xl border border-slate-200 bg-slate-100 object-cover"
            />
          ))}
        </div>
      </Container>
    </section>
  );
}

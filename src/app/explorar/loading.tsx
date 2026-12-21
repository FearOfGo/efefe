export default function Loading() {
  return (
    <>
      <div className="h-16 bg-ink" />
      <main
        aria-busy="true"
        aria-label="Cargando"
        className="mx-auto max-w-[1200px] px-4 py-8 sm:py-12"
      >
        <div className="skeleton mb-10 h-10 w-56" />
        <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="skeleton aspect-square" />
          ))}
        </div>
      </main>
    </>
  );
}

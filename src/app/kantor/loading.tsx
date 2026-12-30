export default function KantorLoading() {
  return (
    <section className="space-y-6 animate-pulse">
      <div className="grid md:grid-cols-12 gap-6">
        <div className="md:col-span-4 h-52 bg-white rounded-3xl shadow-card" />
        <div className="md:col-span-8 space-y-4">
          <div className="h-28 bg-white rounded-3xl shadow-card" />
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="h-20 bg-white rounded-2xl shadow-card" />
            <div className="h-20 bg-white rounded-2xl shadow-card" />
          </div>
        </div>
      </div>
      <div className="h-56 bg-white rounded-3xl shadow-card" />
    </section>
  );
}

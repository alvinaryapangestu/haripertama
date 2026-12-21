export default function JalurLoading() {
  return (
    <section className="space-y-6 animate-pulse">
      <div>
        <div className="h-8 w-48 bg-ink/10 rounded-xl" />
        <div className="h-4 w-72 bg-ink/10 rounded-lg mt-2" />
      </div>
      <div className="flex gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-8 w-20 bg-white rounded-full" />
        ))}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-64 bg-white rounded-3xl p-6 shadow-card" />
        ))}
      </div>
    </section>
  );
}

export default function RootLoading() {
  return (
    <div
      role="status"
      aria-label="Loading Secret Santa"
      className="space-y-6 animate-pulse"
    >
      <div className="h-32 rounded-3xl border border-amber-300/20 bg-[#102e22]/75" />
      <div className="h-20 rounded-2xl border border-amber-300/15 bg-[#102e22]/65" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="h-44 rounded-2xl border border-amber-300/15 bg-[#102e22]/65" />
        <div className="h-44 rounded-2xl border border-amber-300/15 bg-[#102e22]/65" />
        <div className="hidden h-44 rounded-2xl border border-amber-300/15 bg-[#102e22]/65 xl:block" />
      </div>
    </div>
  );
}

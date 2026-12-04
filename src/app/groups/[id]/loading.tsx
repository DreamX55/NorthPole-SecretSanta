export default function GroupRoomLoading() {
  return (
    <div
      role="status"
      aria-label="Loading Secret Santa room"
      className="space-y-6 animate-pulse"
    >
      <div className="h-6 w-36 rounded-lg bg-[#102e22]/80" />
      <div className="h-44 rounded-3xl border border-amber-300/20 bg-[#102e22]/80" />
      <div className="h-28 rounded-2xl border border-amber-300/20 bg-[#102e22]/75" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 rounded-2xl border border-amber-300/15 bg-[#102e22]/70" />
        <div className="h-64 rounded-2xl border border-amber-300/15 bg-[#102e22]/70" />
      </div>
    </div>
  );
}

"use client";

export default function StatusPillButton({
  status,
  updating,
  onClick,
}: {
  status: "active" | "inactive" | string;
  updating: boolean;
  onClick: () => void;
}) {
  const isActive = status === "active";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={updating}
      title={isActive ? "Click to mark Inactive" : "Click to mark Active"}
      className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full border transition cursor-pointer shrink-0 disabled:opacity-60 ${
        isActive
          ? "text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200"
          : "text-slate-600 bg-slate-100 hover:bg-slate-200 border-slate-300"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          updating ? "bg-amber-500 animate-ping" : isActive ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      <span>{updating ? "Updating..." : isActive ? "Active" : "Inactive"}</span>
    </button>
  );
}

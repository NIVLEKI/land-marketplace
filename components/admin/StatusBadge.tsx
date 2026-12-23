const STYLES: Record<string, string> = {
  AVAILABLE: "bg-[#DDE8D3] text-[#1B4D2E]",
  UNDER_OFFER: "bg-[#F3E7C2] text-[#5C4A12]",
  SOLD: "bg-[#111111] text-[#F7F3E8]",
  PENDING: "bg-[#EDEAE0] text-[#55584F]",
  REQUESTED: "bg-[#F3E7C2] text-[#5C4A12]",
  CONFIRMED: "bg-[#DDE8D3] text-[#1B4D2E]",
  COMPLETED: "bg-[#1B4D2E] text-white",
  CANCELLED: "bg-[#EDEAE0] text-[#8B1E1E]",
  QUOTED: "bg-[#F3E7C2] text-[#5C4A12]",
  PAID: "bg-[#2F7D4A] text-white",
};

export default function StatusBadge({ status }: { status: string }) {
  const style = STYLES[status] ?? "bg-[#EDEAE0] text-[#55584F]";
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {status.replace("_", " ")}
    </span>
  );
}
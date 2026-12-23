// little coloured stamps for order status, like the "NEW!" gifs everyone had
const LOOKS: Record<string, [string, string]> = {
  new: ["new!", "badge-new"],
  paid: ["paid", "badge-paid"],
  sent: ["posted", "badge-sent"],
  done: ["completed", "badge-done"],
  cancelled: ["cancelled", "badge-off"],
};

export default function StatusBadge({ status, pickup }: { status: string; pickup?: boolean }) {
  const [text, cls] = LOOKS[status] || [status, ""];
  return <span className={"badge " + cls}>{status === "sent" && pickup ? "picked up" : text}</span>;
}

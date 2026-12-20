import { whatsappLink } from "@/lib/site";

export default function WhatsAppButton({
  message,
  label = "Chat on WhatsApp",
  className = "",
}: {
  message: string;
  label?: string;
  className?: string;
}) {
  return (
    <a
      href={whatsappLink(message)}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center justify-center gap-2 rounded-xl border border-forest px-4 py-3 text-center font-semibold text-forest hover:bg-mint ${className}`}
    >
      <svg
        viewBox="0 0 16 16"
        className="h-4 w-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 4.5A1.5 1.5 0 014.5 3h7A1.5 1.5 0 0113 4.5v5a1.5 1.5 0 01-1.5 1.5H7l-3 2.5V11h-.5A1.5 1.5 0 013 9.5v-5z" />
      </svg>
      {label}
    </a>
  );
}
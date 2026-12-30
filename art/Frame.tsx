export function Frame({ amount }: { amount: number }) {
  return (
    <span className="currency" aria-label={amount + " Frames"}>
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        width="1.18em"
        height="1.18em"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="3" y="3" width="18" height="18" rx="6" />
        <path d="M8 16V8h9M8 12h6" />
      </svg>
      {amount}
    </span>
  );
}

export function PageBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-20 overflow-hidden bg-[#f6f6f9] dark:bg-[#0a0a10]">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,color-mix(in_oklch,var(--foreground)_5%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklch,var(--foreground)_5%,transparent)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_top,black,transparent_75%)] bg-size-[40px_40px]" />
      <div className="absolute -top-48 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl dark:bg-primary/20" />
      <div className="absolute -right-40 -bottom-40 size-[28rem] rounded-full bg-amber-400/10 blur-3xl" />
    </div>
  );
}

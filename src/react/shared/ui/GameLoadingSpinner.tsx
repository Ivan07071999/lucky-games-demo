export function GameLoadingSpinner({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="fixed inset-0 z-10 flex items-center justify-center bg-[#1b1621]"
    >
      <div
        aria-hidden="true"
        className="h-12 w-12 animate-spin rounded-full border-[5px] border-[#302a34] border-t-[#17151a] motion-reduce:animate-none"
      />
    </div>
  );
}

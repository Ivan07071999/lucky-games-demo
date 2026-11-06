type GameLoadErrorProps = {
  message: string;
  retry: string;
  onRetry: () => void;
};

export function GameLoadError({ message, retry, onRetry }: GameLoadErrorProps) {
  return (
    <div
      role="alert"
      className="fixed inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-[#1b1621] px-6 text-center text-[#f4dfaf]"
    >
      <p>{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded-md border border-[#a9874a] px-6 py-2 text-[#f4dfaf] transition-colors hover:bg-[#a9874a]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4dfaf]"
      >
        {retry}
      </button>
    </div>
  );
}

/** The end of a guide page: the road goes on to the next stop. */
export function NextStop({ name, onNext }: { name: string; onNext: () => void }) {
  return (
    <button type="button" className="next-stop" onClick={onNext}>
      <span>
        <span className="next-stop__label">Next</span> {name}
      </span>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3 10h13M10.5 4l6 6-6 6" />
      </svg>
    </button>
  );
}

interface SignatureMeterProps {
  count: number;
  total?: number;
}

/** Veinte casillas: una por firma del libro de visitas. */
export function SignatureMeter({ count, total = 20 }: SignatureMeterProps) {
  return (
    <div
      role="img"
      aria-label={`${count} de ${total} firmas`}
      className="flex h-6 gap-[3px]"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`slot h-full flex-1 origin-bottom rounded-[2px] ${
            i < count ? "bg-link" : "bg-line"
          }`}
          style={{ "--i": i } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

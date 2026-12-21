interface AvatarProps {
  src: string | null | undefined;
  username: string;
  className?: string;
}

export function Avatar({ src, username, className = "h-12 w-12" }: AvatarProps) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-body text-page ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <span aria-hidden="true" className="display text-[0.9em] uppercase">
          {username.slice(0, 2)}
        </span>
      )}
    </span>
  );
}

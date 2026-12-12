import { youTubeId } from "@/utils";

/** Plays a product video: a YouTube link or an uploaded/direct video file. */
export function ProductVideoPlayer({
  url,
  title,
  className = "",
}: {
  url: string;
  title: string;
  className?: string;
}) {
  const id = youTubeId(url);
  if (id) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`}
        title={title}
        className={className}
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }
  return (
    <video
      key={url}
      src={url}
      aria-label={title}
      className={className}
      controls
      playsInline
      preload="metadata"
    />
  );
}

/** Small preview with a play mark, for thumbnail rows. */
export function ProductVideoThumb({ url }: { url: string }) {
  const id = youTubeId(url);
  return (
    <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-md bg-slate-900">
      {id ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
          alt=""
          className="h-full w-full object-cover opacity-80"
        />
      ) : (
        <video
          src={`${url}#t=0.1`}
          className="h-full w-full object-cover opacity-80"
          muted
          playsInline
          preload="metadata"
          tabIndex={-1}
          aria-hidden="true"
        />
      )}
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="absolute h-5 w-5 fill-white drop-shadow"
      >
        <path d="M8 5v14l11-7z" />
      </svg>
    </span>
  );
}

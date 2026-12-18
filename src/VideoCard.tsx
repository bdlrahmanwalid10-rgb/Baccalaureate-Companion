import { useState } from "react";

export function VideoCard({
  id,
  title,
  vertical = false,
}: {
  id: string;
  title: string;
  vertical?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const thumb = `https://img.youtube.com/vi/${id}/${vertical ? "oar2" : "maxresdefault"}.jpg`;
  const fallback = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

  return (
    <div className="spot group overflow-hidden rounded-3xl">
      <div className={`relative w-full bg-black ${vertical ? "aspect-[9/16]" : "aspect-video"}`}>
        {playing ? (
          <iframe
            className="absolute inset-0 h-full w-full border-0"
            src={`https://www.youtube.com/embed/${id}?autoplay=1&rel=0`}
            title={`${title} - رفيق البكالوريا`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            onClick={() => setPlaying(true)}
            aria-label={`شغّل ${title}`}
            className="absolute inset-0 flex h-full w-full cursor-pointer items-center justify-center overflow-hidden"
          >
            <img
              src={thumb}
              onError={(e) => {
                const img = e.currentTarget;
                if (img.src !== fallback) img.src = fallback;
              }}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-110 group-hover:opacity-100"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />
            <span className="pulse-ring relative flex h-16 w-16 items-center justify-center rounded-full bg-gold text-bg shadow-2xl transition-transform duration-300 group-hover:scale-110">
              <svg viewBox="0 0 24 24" className="h-7 w-7 -scale-x-100 fill-current">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <div className="flex items-center justify-between px-4 py-3 text-sm text-dim">
        <span className="font-medium text-white/90">{title}</span>
        <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs">{vertical ? "شورت" : "فيديو"}</span>
      </div>
    </div>
  );
}

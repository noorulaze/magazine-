import React from "react";

const LOCAL_DIMENSIONS: Record<string, { width: number; height: number }> = {
  "archive-library": { width: 1200, height: 670 },
  "essay-qalam": { width: 1280, height: 720 },
  "research-manuscripts": { width: 1200, height: 675 },
  "cover-heritage": { width: 720, height: 960 },
  "cover-philosophy": { width: 720, height: 960 },
  "cover-poetry": { width: 720, height: 964 },
};

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}

export function EditorialImage({
  src,
  alt,
  className = "w-full h-full object-cover",
  priority = false,
}: EditorialImageProps) {
  const localMatch = /^\/images\/([a-z0-9-]+)\.jpg$/i.exec(src);
  const baseName = localMatch?.[1];
  const dims = baseName ? LOCAL_DIMENSIONS[baseName] : undefined;

  const loading = priority ? "eager" : "lazy";
  const decoding = priority ? "sync" : "async";
  const fetchPriority = priority ? "high" : "auto";

  if (baseName && dims) {
    return (
      <picture className="block w-full h-full">
        <source srcSet={`/images/${baseName}.webp`} type="image/webp" />
        <img
          src={src}
          alt={alt}
          width={dims.width}
          height={dims.height}
          loading={loading}
          decoding={decoding}
          fetchPriority={fetchPriority}
          className={className}
        />
      </picture>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      className={className}
    />
  );
}

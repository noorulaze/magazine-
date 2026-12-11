import React from "react";

interface LocalImageMeta {
  width: number;
  height: number;
  portrait?: boolean;
  fillPosition: string;
  thumbPosition?: string;
}

const IMAGE_META: Record<string, LocalImageMeta> = {
  "archive-library": {
    width: 1200,
    height: 670,
    fillPosition: "object-[center_58%]",
    thumbPosition: "object-[46%_55%]",
  },
  "essay-qalam": {
    width: 1280,
    height: 720,
    fillPosition: "object-center",
    thumbPosition: "object-[60%_56%]",
  },
  "research-manuscripts": {
    width: 1200,
    height: 675,
    fillPosition: "object-[center_56%]",
    thumbPosition: "object-[48%_56%]",
  },
  "cover-heritage": {
    width: 720,
    height: 960,
    portrait: true,
    fillPosition: "object-[center_42%]",
  },
  "cover-philosophy": {
    width: 720,
    height: 960,
    portrait: true,
    fillPosition: "object-center",
  },
  "cover-poetry": {
    width: 720,
    height: 964,
    portrait: true,
    fillPosition: "object-center",
  },
};

export type EditorialImageMode = "editorial" | "contain" | "fill";

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  mode?: EditorialImageMode;
  objectPosition?: string;
  useThumbPosition?: boolean;
}

function resolveFitAndPosition(
  meta: LocalImageMeta | undefined,
  mode: EditorialImageMode,
  objectPosition: string | undefined,
  useThumbPosition: boolean
): string {
  if (mode === "contain") {
    return `object-contain ${objectPosition ?? "object-center"}`;
  }

  if (mode === "editorial" && meta?.portrait) {
    return `object-contain ${
      objectPosition ?? "object-center"
    } [mask-image:linear-gradient(to_left,transparent,black_7%,black_93%,transparent)]`;
  }

  const resolvedPos =
    objectPosition ??
    (useThumbPosition ? meta?.thumbPosition : undefined) ??
    meta?.fillPosition ??
    "object-center";

  return `object-cover ${resolvedPos}`;
}

export function EditorialImage({
  src,
  alt,
  className = "w-full h-full",
  priority = false,
  sizes,
  mode = "editorial",
  objectPosition,
  useThumbPosition = false,
}: EditorialImageProps) {
  const localMatch = /^\/images\/([a-z0-9-]+)\.jpg$/i.exec(src);
  const baseName = localMatch?.[1];
  const meta = baseName ? IMAGE_META[baseName] : undefined;

  const loading = priority ? "eager" : "lazy";
  const decoding = priority ? "sync" : "async";
  const fetchPriority = priority ? "high" : "auto";
  const fitAndPosition = resolveFitAndPosition(
    meta,
    mode,
    objectPosition,
    useThumbPosition
  );
  const imgClassName = `${fitAndPosition} ${className}`.trim();

  if (baseName && meta) {
    return (
      <picture className="block w-full h-full">
        <source srcSet={`/images/${baseName}.webp`} type="image/webp" />
        <img
          src={src}
          alt={alt}
          width={meta.width}
          height={meta.height}
          sizes={sizes}
          loading={loading}
          decoding={decoding}
          fetchPriority={fetchPriority}
          className={imgClassName}
        />
      </picture>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={alt}
      sizes={sizes}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      className={imgClassName}
    />
  );
}

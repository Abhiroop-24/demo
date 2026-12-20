import type { Polaroid } from "@/lib/polaroids";

/** How an undeveloped print looks before it reaches the light. */
export const UNDEVELOPED = "brightness(0.35) saturate(0) sepia(0.7)";
export const DEVELOPED = "brightness(1) saturate(1) sepia(0)";

/**
 * One polaroid. Its width comes from the `--pw` CSS variable of an ancestor;
 * everything else is proportional to it.
 */
export function PolaroidFrame({
  photo,
  captionSize,
  undeveloped = false,
  eager = false,
}: {
  photo: Polaroid;
  captionSize: string;
  undeveloped?: boolean;
  eager?: boolean;
}) {
  return (
    <div data-frame className="polaroid-frame">
      <div className="absolute left-[6%] right-[6%] top-[4.98%] aspect-square overflow-hidden bg-undeveloped">
        <img
          data-photo
          src={photo.src}
          alt={photo.caption}
          width={800}
          height={800}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          className="absolute left-[-10%] top-0 h-full w-[120%] max-w-none select-none object-cover object-[50%_35%]"
          style={undeveloped ? { filter: UNDEVELOPED } : undefined}
        />
        {undeveloped && <div data-cover aria-hidden className="absolute inset-0 bg-undeveloped" />}
      </div>
      <div className="absolute inset-x-[6%] bottom-0 flex h-[22%] items-center">
        <p
          className="-rotate-[1.5deg] pr-[4%] text-left font-hand leading-[0.92]"
          style={{ fontSize: captionSize }}
        >
          {photo.caption}
        </p>
      </div>
    </div>
  );
}

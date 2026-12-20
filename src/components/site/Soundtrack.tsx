import { useEffect, useRef } from "react";
import { registerAudio } from "@/lib/audio";

/** The film's song. Drop the file at public/audio/song.mp3; absent, it stays silent. */
export function Soundtrack() {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    registerAudio(ref.current);
    return () => registerAudio(null);
  }, []);
  return (
    <audio
      ref={ref}
      src={`${import.meta.env.BASE_URL}audio/song.mp3`}
      loop
      preload="none"
      className="hidden"
    />
  );
}

import { useEffect, useState } from "react";

/** Types `text` out one character at a time; restarts whenever the text changes. */
export function useTypewriter(text: string, msPerChar = 35) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(0);
    if (!text) return;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) window.clearInterval(id);
    }, msPerChar);
    return () => window.clearInterval(id);
  }, [text, msPerChar]);

  return text.slice(0, count);
}

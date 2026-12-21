import { useEffect, useState } from "react";

/**
 * The colour of a poster's edges, so the letterbox around the video melts into the film
 * instead of sitting there as a black frame. Falls back to null (plain black) if the image can't be read.
 */
export function usePosterTone(url: string): string | null {
  const [tone, setTone] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    setTone(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const n = 16, cv = document.createElement("canvas");
        cv.width = n; cv.height = n;
        const ctx = cv.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, n, n);
        const d = ctx.getImageData(0, 0, n, n).data;
        let r = 0, g = 0, b = 0, k = 0;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          if (x > 0 && x < n - 1 && y > 0 && y < n - 1) continue; // border pixels only
          const i = (y * n + x) * 4;
          r += d[i]; g += d[i + 1]; b += d[i + 2]; k++;
        }
        if (!off && k) setTone(`rgb(${Math.round(r / k)} ${Math.round(g / k)} ${Math.round(b / k)})`);
      } catch { /* tainted canvas: keep black */ }
    };
    img.src = url;
    return () => { off = true; };
  }, [url]);
  return tone;
}

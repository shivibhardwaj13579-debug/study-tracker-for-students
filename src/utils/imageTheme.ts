export interface ExtractedImageTheme {
  dataUrl: string;
  suggestedMode: "light" | "dark";
  suggestedAccent: string;
  swatches: string[];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function processUploadedThemeImage(
  file: File
): Promise<ExtractedImageTheme> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const maxDim = 1400;
        let width = img.naturalWidth || 1200;
        let height = img.naturalHeight || 800;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas rendering unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        // Compress to JPEG for reliable localStorage persistence
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);

        // Sample a 24x24 grid for brightness and accent color extraction
        const sampleCanvas = document.createElement("canvas");
        sampleCanvas.width = 24;
        sampleCanvas.height = 24;
        const sCtx = sampleCanvas.getContext("2d");
        let totalLum = 0;
        let bestAccent = "#1D4ED8";
        let bestSatScore = -1;
        const swatchBuckets: string[] = [];

        if (sCtx) {
          sCtx.drawImage(img, 0, 0, 24, 24);
          const { data } = sCtx.getImageData(0, 0, 24, 24);
          const count = data.length / 4;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            totalLum += lum;

            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const sat = max === 0 ? 0 : (max - min) / max;
            // Prefer rich mid-tone colors for legible accent buttons
            const midToneBonus = 1 - Math.abs(lum - 0.45);
            const score = sat * 2 + midToneBonus * 0.5;
            if (score > bestSatScore && lum > 0.15 && lum < 0.82) {
              bestSatScore = score;
              bestAccent = rgbToHex(r, g, b);
            }
            if (i % 144 === 0 && swatchBuckets.length < 4) {
              swatchBuckets.push(rgbToHex(r, g, b));
            }
          }
          const avgLum = totalLum / count;
          resolve({
            dataUrl,
            suggestedMode: avgLum < 0.46 ? "dark" : "light",
            suggestedAccent: bestAccent,
            swatches:
              swatchBuckets.length > 0
                ? swatchBuckets
                : [bestAccent, "#1E293B", "#F8FAFC"],
          });
          return;
        }

        resolve({
          dataUrl,
          suggestedMode: "light",
          suggestedAccent: "#1D4ED8",
          swatches: ["#1D4ED8", "#1E293B", "#F8FAFC"],
        });
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

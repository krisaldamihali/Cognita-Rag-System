export type HistologyExample = {
  id: string;
  label: string;
  hint: string;
  src: string;
};

export const HISTOLOGY_EXAMPLES: HistologyExample[] = [];

export async function loadExampleImage(
  example: HistologyExample,
): Promise<{ base64: string; mimeType: string; preview: string }> {
  const res = await fetch(example.src);
  if (!res.ok) throw new Error(`Could not load sample image (${res.status}).`);
  const blob = await res.blob();
  const mimeType = blob.type || (example.src.endsWith(".png") ? "image/png" : "image/jpeg");
  const preview = URL.createObjectURL(blob);
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      resolve(dataUrl.split(",")[1] ?? "");
    };
    reader.onerror = () => reject(new Error("Failed to read sample image."));
    reader.readAsDataURL(blob);
  });
  return { base64, mimeType, preview };
}

export type HistologyExample = {
  id: string;
  label: string;
  hint: string;
  /** Local file in public/histology-examples/ (PNG or JPG). */
  src: string;
};

/** Histopathology sample slides from public/histology-examples/ */
export const HISTOLOGY_EXAMPLES: HistologyExample[] = [
  {
    id: "ductal-carcinoma",
    label: "Ductal carcinoma",
    hint: "Malignant — invasive ductal pattern",
    src: "/histology-examples/ductal_carcinoma.png",
  },
  {
    id: "lobular-carcinoma",
    label: "Lobular carcinoma",
    hint: "Malignant — lobular architecture",
    src: "/histology-examples/lobular_carcinoma.png",
  },
  {
    id: "fibroadenoma",
    label: "Fibroadenoma",
    hint: "Benign — fibroepithelial lesion",
    src: "/histology-examples/fibroadenoma.png",
  },
  {
    id: "adenosis",
    label: "Sclerosing adenosis",
    hint: "Benign — adenosis pattern",
    src: "/histology-examples/adenosis.png",
  },
];

export async function loadExampleImage(example: HistologyExample): Promise<{ base64: string; mimeType: string; preview: string }> {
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

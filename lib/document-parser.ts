import path from "node:path";
import { pathToFileURL } from "node:url";

export async function parseUploadedFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const ext = path.extname(name);
  const buffer = Buffer.from(await file.arrayBuffer());

  if (ext === ".pdf" || file.type === "application/pdf") {
    const { PDFParse } = await import("pdf-parse");
    const workerSrc = pathToFileURL(
      path.join(process.cwd(), "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.mjs"),
    ).href;
    PDFParse.setWorker(workerSrc);
    const parser = new PDFParse({
      data: buffer,
      standardFontDataUrl: `${pathToFileURL(
        path.join(process.cwd(), "node_modules", "pdfjs-dist", "standard_fonts"),
      ).href}/`,
      isEvalSupported: false,
      useWorkerFetch: false,
    });
    try {
      const result = await parser.getText();
      return result.text.trim();
    } finally {
      await parser.destroy();
    }
  }

  if (ext === ".docx" || file.type.includes("wordprocessingml")) {
    const mammoth = await import("mammoth");
    const parsed = await mammoth.extractRawText({ buffer });
    return parsed.value ?? "";
  }

  if ([".xlsx", ".xls", ".csv"].includes(ext)) {
    const xlsx = await import("xlsx");
    const workbook = xlsx.read(buffer, { type: "buffer" });
    return workbook.SheetNames.map((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      return `# ${sheetName}\n${xlsx.utils.sheet_to_csv(sheet)}`;
    }).join("\n\n");
  }

  if (ext === ".pptx" || file.type.includes("presentationml")) {
    throw new Error(
      "PowerPoint (.pptx) files must be indexed by the Python RAG service. " +
        "Ensure python -m python_rag.server is running and retry the upload.",
    );
  }

  if (file.type.startsWith("text/") || [".md", ".txt", ".json", ".js", ".ts", ".tsx", ".py", ".java", ".cs", ".sql"].includes(ext)) {
    return buffer.toString("utf8");
  }

  return buffer.toString("utf8").replace(/\u0000/g, " ").trim();
}

"use client";

import { useState, useCallback, useRef } from "react";
import { PDFDocument } from "pdf-lib";

interface ImageFile {
  id: string;
  file: File;
  preview: string;
  name: string;
}

export default function Home() {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isConverting, setIsConverting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  const addFiles = useCallback((files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) =>
      /\.(png|jpe?g)$/i.test(f.name)
    );

    const newImages: ImageFile[] = imageFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
      name: file.name,
    }));

    setImages((prev) => [...prev, ...newImages]);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      if (e.dataTransfer.files.length > 0) {
        addFiles(e.dataTransfer.files);
      }
    },
    [addFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const removeImage = (id: string) => {
    setImages((prev) => {
      const img = prev.find((i) => i.id === id);
      if (img) URL.revokeObjectURL(img.preview);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    images.forEach((img) => URL.revokeObjectURL(img.preview));
    setImages([]);
  };

  const handleDragStart = (index: number) => {
    dragItem.current = index;
  };

  const handleDragEnter = (index: number) => {
    dragOverItem.current = index;
  };

  const handleDragEnd = () => {
    if (dragItem.current === null || dragOverItem.current === null) return;
    const copy = [...images];
    const draggedItem = copy[dragItem.current];
    copy.splice(dragItem.current, 1);
    copy.splice(dragOverItem.current, 0, draggedItem);
    dragItem.current = null;
    dragOverItem.current = null;
    setImages(copy);
  };

  const convertToPdf = async () => {
    if (images.length === 0) return;
    setIsConverting(true);
    setProgress(0);

    try {
      const pdfDoc = await PDFDocument.create();

      for (let i = 0; i < images.length; i++) {
        const file = images[i].file;
        const arrayBuffer = await file.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);

        let embeddedImage;
        if (/\.png$/i.test(file.name)) {
          embeddedImage = await pdfDoc.embedPng(bytes);
        } else {
          embeddedImage = await pdfDoc.embedJpg(bytes);
        }

        const page = pdfDoc.addPage([
          embeddedImage.width,
          embeddedImage.height,
        ]);
        page.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: embeddedImage.width,
          height: embeddedImage.height,
        });

        setProgress(Math.round(((i + 1) / images.length) * 100));
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = "output.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Error converting: " + (err as Error).message);
    } finally {
      setIsConverting(false);
      setProgress(0);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 20px" }}>
      <h1 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: 8 }}>
        Images to PDF
      </h1>
      <p style={{ color: "#888", marginBottom: 32, fontSize: "0.95rem" }}>
        Drop images, reorder, and convert to PDF — all in your browser
      </p>

      {/* Drop Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        style={{
          width: "100%",
          maxWidth: 720,
          border: `2px dashed ${isDragOver ? "#3b82f6" : "#333"}`,
          borderRadius: 12,
          padding: "48px 24px",
          textAlign: "center",
          cursor: "pointer",
          backgroundColor: isDragOver ? "rgba(59,130,246,0.08)" : "transparent",
          transition: "all 0.2s",
          marginBottom: 32,
        }}
      >
        <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>📁</div>
        <p style={{ fontSize: "1.1rem", fontWeight: 500, marginBottom: 4 }}>
          Click or drag images here
        </p>
        <p style={{ color: "#666", fontSize: "0.85rem" }}>
          Supports PNG, JPG, JPEG
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg"
          multiple
          style={{ display: "none" }}
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
      </div>

      {/* Image List */}
      {images.length > 0 && (
        <div style={{ width: "100%", maxWidth: 720 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: "0.9rem", color: "#888" }}>
              {images.length} image{images.length > 1 ? "s" : ""} — drag to reorder
            </span>
            <button
              onClick={clearAll}
              style={{
                background: "none",
                border: "1px solid #333",
                color: "#888",
                padding: "6px 14px",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: "0.85rem",
              }}
            >
              Clear all
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {images.map((img, index) => (
              <div
                key={img.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragEnter={() => handleDragEnter(index)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => e.preventDefault()}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 14px",
                  backgroundColor: "#141414",
                  borderRadius: 8,
                  border: "1px solid #222",
                  cursor: "grab",
                }}
              >
                <span style={{ color: "#555", fontSize: "0.8rem", minWidth: 24 }}>
                  {index + 1}
                </span>
                <img
                  src={img.preview}
                  alt={img.name}
                  style={{
                    width: 48,
                    height: 48,
                    objectFit: "cover",
                    borderRadius: 4,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    flex: 1,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontSize: "0.9rem",
                  }}
                >
                  {img.name}
                </span>
                <button
                  onClick={() => removeImage(img.id)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#555",
                    cursor: "pointer",
                    fontSize: "1.2rem",
                    padding: "4px 8px",
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          {/* Convert Button */}
          <button
            onClick={convertToPdf}
            disabled={isConverting}
            style={{
              width: "100%",
              marginTop: 24,
              padding: "14px 0",
              fontSize: "1rem",
              fontWeight: 600,
              border: "none",
              borderRadius: 8,
              cursor: isConverting ? "not-allowed" : "pointer",
              backgroundColor: isConverting ? "#1a3a5c" : "#2563eb",
              color: "#fff",
              transition: "background-color 0.2s",
            }}
          >
            {isConverting
              ? `Converting... ${progress}%`
              : `Convert ${images.length} image${images.length > 1 ? "s" : ""} to PDF`}
          </button>
        </div>
      )}

      <footer style={{ marginTop: "auto", paddingTop: 48, color: "#444", fontSize: "0.8rem" }}>
        100% client-side — your images never leave your browser
      </footer>
    </div>
  );
}

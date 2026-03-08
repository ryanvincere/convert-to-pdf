import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Images to PDF Converter",
  description: "Convert multiple images to a single PDF file",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, sans-serif", backgroundColor: "#0a0a0a", color: "#ededed" }}>
        {children}
      </body>
    </html>
  );
}

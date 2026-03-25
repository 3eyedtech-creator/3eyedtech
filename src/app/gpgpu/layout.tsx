import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "GPGPU Architecture Explorer — 3eyedtech",
  description:
    "Interactive CUDA & GPU Architecture Learning Tool. Visualize thread hierarchies, SM allocation, memory hierarchy, and performance analysis.",
};

export default function GpgpuLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}

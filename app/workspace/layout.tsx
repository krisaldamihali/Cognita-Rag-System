import { WorkspaceShell } from "@/components/dashboard/workspace-shell";
import { AuroraBackground } from "@/components/three/aurora-background";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="relative h-screen overflow-hidden">
      <AuroraBackground />
      <WorkspaceShell>{children}</WorkspaceShell>
    </div>
  );
}

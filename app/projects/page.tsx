import type { Metadata } from "next"
import { ProjectsPage } from "@/components/mp/projects-page"

export const metadata: Metadata = {
  title: "Projects | SUBIT",
  description: "Websites designed and built by Subit: VEXORA, NOIRÉ and the subit.site portfolio.",
  alternates: { canonical: "/projects" },
}

export default function Page() {
  return <ProjectsPage />
}

import { Suspense } from "react";
import { ProjectDetailView } from "@/features/projects/project-detail";

async function Project({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  return <ProjectDetailView key={id} id={id} />;
}

export default function ProjectPage(props: PageProps<"/projects/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="workbench-width" aria-busy="true">
          正在打开项目…
        </main>
      }
    >
      <Project {...props} />
    </Suspense>
  );
}

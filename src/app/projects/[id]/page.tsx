import { Suspense } from "react";
import {
  ProjectDetailView,
  ProjectLoading,
} from "@/features/projects/project-detail";

async function Project({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  return <ProjectDetailView key={id} id={id} />;
}

export default function ProjectPage(props: PageProps<"/projects/[id]">) {
  return (
    <Suspense fallback={<ProjectLoading />}>
      <Project {...props} />
    </Suspense>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { FanAppRuntime } from "@/pages/FanAppPublicPage";
import { DEFAULT_EXPERIENCE_CONFIG } from "@/lib/experienceConfig";
import { applyExperienceTemplate, EXPERIENCE_TEMPLATES } from "@/lib/experienceTemplates";

export const Route = createFileRoute("/preview/$templateId")({
  head: () => ({
    meta: [
      { title: "Design preview · Players Circle" },
      { name: "description", content: "Preserved Players Circle fan-app design, shown without live data." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TemplatePreview,
});

function TemplatePreview() {
  const { templateId } = Route.useParams();
  const template = EXPERIENCE_TEMPLATES.find((t) => t.id === templateId);
  const experience = useMemo(
    () => (template ? applyExperienceTemplate(DEFAULT_EXPERIENCE_CONFIG, template) : null),
    [template],
  );
  if (!experience) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-black text-white">
        <p>Design not found.</p>
        <Link to="/" className="underline">Back to Players Circle</Link>
      </main>
    );
  }
  return (
    <>
      <div className="fixed bottom-3 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-black/80 px-3 py-1 text-[11px] text-white/80 backdrop-blur">
        Design preview — template content, not live athlete data
      </div>
      <FanAppRuntime experience={experience} athleteId={null} appSlug={`preview-${templateId}`} />
    </>
  );
}

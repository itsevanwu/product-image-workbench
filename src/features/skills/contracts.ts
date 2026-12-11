export const maxSkillMarkdownLength = 20_000;

export type SkillDefinition = {
  id: string;
  label: string;
  description: string;
  defaultMarkdown: string;
};

export type SkillView = Omit<SkillDefinition, "defaultMarkdown"> & {
  markdown: string;
  revision: string;
  version: number;
};

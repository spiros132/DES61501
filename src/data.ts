import type { RawProject, ResearchProject, I18n } from './types';

// Schemas and structural checks (duplicate ids, dangling references) run at
// build/test time via scripts/validate-json.mjs; the deployed JSON is trusted.
export async function loadProject(path: string): Promise<RawProject> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load research data (${response.status}).`);
  return await response.json();
}

export async function loadI18n(path: string): Promise<I18n> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load translations (${response.status}).`);
  return await response.json();
}

/** Merges the language file over the research structure into the resolved
 * project the UI renders. Missing keys fall back to the raw id / empty text. */
export function resolveProject(project: RawProject, strings: I18n): ResearchProject {
  const texts = strings.research;
  Object.keys(texts.components).forEach((id) => {
    if (!project.components.some((component) => component.id === id)) {
      console.warn(`i18n: component "${id}" not found in the research data.`);
    }
  });
  Object.keys(texts.sources).forEach((id) => {
    if (!project.sources.some((source) => source.id === id)) {
      console.warn(`i18n: source "${id}" not found in the research data.`);
    }
  });
  return {
    id: project.id,
    components: project.components.map((component) => {
      const text = texts.components[component.id];
      return {
        ...component,
        title: text?.title ?? component.id,
        description: text?.description ?? '',
      };
    }),
    connections: project.connections,
    sources: project.sources.map((source) => {
      const text = texts.sources[source.id];
      return {
        ...source,
        sourceType: strings.ui.sourceTypes[source.sourceType] ?? source.sourceType,
        description: text?.description ?? '',
        tags: text?.tags ?? source.tags,
        notes: text?.notes,
      };
    }),
  };
}

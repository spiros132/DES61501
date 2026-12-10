import {
  ProjectSchema, I18nSchema,
  type RawProject, type ResearchProject, type I18n,
} from './types';

export async function loadProject(path: string): Promise<RawProject> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load research data (${response.status}).`);
  const raw: unknown = await response.json();
  const result = ProjectSchema.safeParse(raw);
  if (!result.success) {
    console.error('Research JSON validation errors:', result.error.flatten());
    throw new Error('This research file has invalid data. Check the browser console for details.');
  }
  const ids = new Set(result.data.components.map((component) => component.id));
  const broken = result.data.connections.find((edge) => !ids.has(edge.source) || !ids.has(edge.target));
  if (broken) throw new Error(`Connection "${broken.id}" refers to a component that does not exist.`);
  const sourceIds = new Set(result.data.sources.map((source) => source.id));
  const brokenSource = result.data.components.find((component) =>
    component.sourceIds.some((id) => !sourceIds.has(id)),
  );
  if (brokenSource) throw new Error(`Component "${brokenSource.id}" refers to a missing source.`);
  for (const [label, list] of [
    ['component', result.data.components],
    ['source', result.data.sources],
    ['connection', result.data.connections],
  ] as const) {
    const unique = new Set<string>();
    for (const item of list) {
      if (unique.has(item.id)) throw new Error(`Duplicate ${label} id "${item.id}".`);
      unique.add(item.id);
    }
  }
  return result.data;
}

export async function loadI18n(path: string): Promise<I18n> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load translations (${response.status}).`);
  const raw: unknown = await response.json();
  const result = I18nSchema.safeParse(raw);
  if (!result.success) {
    console.error('Translation file validation errors:', result.error.flatten());
    throw new Error('This translation file has invalid data. Check the browser console for details.');
  }
  return result.data;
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

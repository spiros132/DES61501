import { ProjectSchema, type ResearchProject } from './types';

export async function loadProject(path: string): Promise<ResearchProject> {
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
  return result.data;
}

export async function loadProjectIndex(): Promise<{ id: string; title: string; file: string }[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}research/index.json`);
  if (!response.ok) throw new Error('Could not load the research project index.');
  return response.json();
}

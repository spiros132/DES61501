import { z } from 'zod';

/**
 * File schemas validate what is on disk. Display text (titles, descriptions,
 * statuses, tags…) lives in public/i18n/<lang>.json; the research file holds
 * only structure and citation data. `resolveProject` merges the two into the
 * resolved types below, which the UI consumes.
 */
export const SourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  authors: z.array(z.string()).default([]),
  url: z.string().url(),
  sourceType: z.string(),
  publicationDate: z.string().optional(),
  publisher: z.string().optional(),
  description: z.string().optional(),
  tags: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

export const ComponentSchema = z.object({
  id: z.string(),
  type: z.enum(['input', 'source', 'node', 'output']),
  title: z.string().optional(),
  description: z.string().optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  sourceIds: z.array(z.string()).default([]),
  status: z.string().optional(),
  evidenceSummary: z.string().optional(),
  confidence: z.string().optional(),
});

export const ConnectionSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  relationship: z.enum(['supports', 'contradicts', 'references', 'relates-to', 'derived-from']),
  description: z.string().optional(),
});

export const ProjectSchema = z.object({
  id: z.string(),
  updatedAt: z.string().optional(),
  components: z.array(ComponentSchema),
  connections: z.array(ConnectionSchema),
  sources: z.array(SourceSchema),
});

export const ResearchTextSchema = z.object({
  title: z.string(),
  description: z.string(),
  status: z.string().optional(),
  evidenceSummary: z.string().optional(),
  confidence: z.string().optional(),
});

export const SourceTextSchema = z.object({
  description: z.string(),
  tags: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

const RelationshipsSchema = z.object({
  supports: z.string(),
  contradicts: z.string(),
  references: z.string(),
  'relates-to': z.string(),
  'derived-from': z.string(),
});

const TypeLabelsSchema = z.object({
  input: z.string(),
  source: z.string(),
  node: z.string(),
  output: z.string(),
});

const UiSchema = z.object({
  brand: z.string(),
  explore: z.string(),
  sources: z.string(),
  toDark: z.string(),
  toLight: z.string(),
  closePanel: z.string(),
  closeDetails: z.string(),
  clearSearch: z.string(),
  mapNav: z.string(),
  referenceLibrary: z.string(),
  searchComponents: z.string(),
  searchSources: z.string(),
  showComponents: z.string(),
  filterAll: z.string(),
  filterInputs: z.string(),
  filterSources: z.string(),
  filterNodes: z.string(),
  filterOutputs: z.string(),
  panelHelp: z.string(),
  noMatchingSources: z.string(),
  sidebarFooter: z.string(),
  loadErrorHeading: z.string(),
  noMatchesHeading: z.string(),
  noMatchesHint: z.string(),
  mapHint: z.string(),
  selectedEyebrow: z.string(),
  detailsHeading: z.string(),
  noDescription: z.string(),
  headingStatus: z.string(),
  headingEvidence: z.string(),
  headingConfidence: z.string(),
  headingSources: z.string(),
  headingConnected: z.string(),
  noSourcesLinked: z.string(),
  noConnected: z.string(),
  researchNotes: z.string(),
  openSource: z.string(),
  sourceTypes: z.record(z.string(), z.string()),
  relationships: RelationshipsSchema,
  typeLabels: TypeLabelsSchema,
});

export const I18nSchema = z.object({
  ui: UiSchema,
  research: z.object({
    components: z.record(z.string(), ResearchTextSchema),
    sources: z.record(z.string(), SourceTextSchema),
  }),
});

export type RawProject = z.infer<typeof ProjectSchema>;
export type ResearchConnection = z.infer<typeof ConnectionSchema>;

export type ResearchComponent = Omit<z.infer<typeof ComponentSchema>, 'title' | 'description'> & {
  title: string;
  description: string;
};

export type Source = Omit<z.infer<typeof SourceSchema>, 'description'> & {
  description: string;
};

export type ResearchProject = {
  id: string;
  components: ResearchComponent[];
  connections: ResearchConnection[];
  sources: Source[];
};

export type I18n = z.infer<typeof I18nSchema>;
export type Ui = z.infer<typeof UiSchema>;
export type TypeLabels = z.infer<typeof TypeLabelsSchema>;
export type ComponentType = ResearchComponent['type'];

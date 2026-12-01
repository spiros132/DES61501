import { z } from 'zod';

export const SourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  authors: z.array(z.string()).default([]),
  url: z.string().url(),
  sourceType: z.string(),
  publicationDate: z.string().optional(),
  publisher: z.string().optional(),
  description: z.string(),
  tags: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

export const ComponentSchema = z.object({
  id: z.string(),
  type: z.enum(['input', 'source', 'node', 'output']),
  title: z.string(),
  description: z.string().default(''),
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
  title: z.string(),
  description: z.string(),
  updatedAt: z.string().optional(),
  components: z.array(ComponentSchema),
  connections: z.array(ConnectionSchema),
  sources: z.array(SourceSchema),
});

export type Source = z.infer<typeof SourceSchema>;
export type ResearchComponent = z.infer<typeof ComponentSchema>;
export type ResearchConnection = z.infer<typeof ConnectionSchema>;
export type ResearchProject = z.infer<typeof ProjectSchema>;
export type ComponentType = ResearchComponent['type'];

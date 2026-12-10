// Data validation runs at build/test time, not in the browser: the client
// bundle trusts the deployed JSON, so bad edits fail loudly here instead of
// silently in a browser console. Requires Node 22.6+ (direct TS execution).
import { readFileSync } from 'node:fs';
import { ProjectSchema, I18nSchema } from '../src/types.ts';

const researchPath = 'public/research/mong-caregiver-burden-research.json';
const files = [
  [researchPath, ProjectSchema],
  ['public/i18n/en.json', I18nSchema],
  ['public/i18n/ko.json', I18nSchema],
];

let failed = false;
let project = null;
for (const [path, schema] of files) {
  const raw = JSON.parse(readFileSync(path, 'utf8'));
  const result = schema.safeParse(raw);
  if (!result.success) {
    console.error(`${path}:`, result.error.flatten());
    failed = true;
  } else if (path === researchPath) {
    project = result.data;
  }
}

if (project) {
  for (const [label, list] of [
    ['component', project.components],
    ['source', project.sources],
    ['connection', project.connections],
  ]) {
    const unique = new Set();
    for (const item of list) {
      if (unique.has(item.id)) {
        console.error(`${researchPath}: duplicate ${label} id "${item.id}".`);
        failed = true;
      }
      unique.add(item.id);
    }
  }
  const ids = new Set(project.components.map((component) => component.id));
  for (const edge of project.connections) {
    if (!ids.has(edge.source) || !ids.has(edge.target)) {
      console.error(`${researchPath}: connection "${edge.id}" refers to a component that does not exist.`);
      failed = true;
    }
  }
  const sourceIds = new Set(project.sources.map((source) => source.id));
  for (const component of project.components) {
    if (component.sourceIds.some((id) => !sourceIds.has(id))) {
      console.error(`${researchPath}: component "${component.id}" refers to a missing source.`);
      failed = true;
    }
  }
}

if (failed) process.exit(1);
console.log('validated research and i18n JSON');

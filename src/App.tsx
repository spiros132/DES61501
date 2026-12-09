import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Controls, MiniMap, ReactFlow, ReactFlowProvider,
  MarkerType, type Edge, type Node, type NodeMouseHandler,
} from '@xyflow/react';
import {
  BookOpen, ExternalLink, FileText, Filter,
  Cloud, Info, Layers3, Moon, Search, Sun, X,
} from 'lucide-react';
import ResearchNode from './nodes/ResearchNode';
import type { I18n, RawProject, ResearchProject, ResearchComponent, Source, Ui, TypeLabels } from './types';
import { loadProject, loadI18n, resolveProject } from './data';

const nodeTypes = { research: ResearchNode };
const PROJECT_FILE = 'research/mong-caregiver-burden-research.json';

/**
 * Stable seeded scatter + rectangle collision packing.
 * Sources/evidence sit within the cloud with the idea nodes. Owner/burden
 * inputs sit outside. Consequence outputs stay in the cloud when they feed
 * another relationship; only terminal outputs are placed outside.
 */
const NODE_W = 260;
const NODE_H = 188;
const NODE_GAP = 96;

function seededUnit(value: string, salt = 0): number {
  let hash = 2166136261 ^ salt;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

function rectanglesOverlap(
  a: { x: number; y: number },
  b: { x: number; y: number },
): boolean {
  const halfW = NODE_W / 2 + NODE_GAP / 2;
  const halfH = NODE_H / 2 + NODE_GAP / 2;
  return Math.abs(a.x - b.x) < halfW * 2 && Math.abs(a.y - b.y) < halfH * 2;
}

function packWithoutOverlap(
  items: ResearchComponent[],
  occupied: Map<string, { x: number; y: number }>,
  startRadius: number,
): Map<string, { x: number; y: number }> {
  const placed = new Map<string, { x: number; y: number }>();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const ordered = [...items].sort((a, b) => seededUnit(a.id, 71) - seededUnit(b.id, 71));

  ordered.forEach((item) => {
    let candidate = { x: 0, y: 0 };
    let found = false;
    for (let attempt = 0; attempt < 12000; attempt += 1) {
      const angle = seededUnit(item.id, 19) * Math.PI * 2 + attempt * goldenAngle;
      const radius = startRadius + Math.sqrt(attempt) * (NODE_W * 0.60);
      candidate = { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
      const allPlaced = [...occupied.values(), ...placed.values()];
      if (!allPlaced.some((point) => rectanglesOverlap(candidate, point))) {
        found = true;
        break;
      }
    }
    // The fallback continues expanding until a collision-free position is found.
    if (!found) {
      let attempt = 12001;
      while (true) {
        const angle = seededUnit(item.id, 19) * Math.PI * 2 + attempt * goldenAngle;
        const radius = startRadius + Math.sqrt(attempt) * (NODE_W * 0.60);
        candidate = { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
        if (![...occupied.values(), ...placed.values()].some((point) => rectanglesOverlap(candidate, point))) break;
        attempt += 1;
      }
    }
    placed.set(item.id, candidate);
  });
  return placed;
}

// Every node position is computed once per loaded project; filtering and
// search reuse the cached positions instead of re-packing the visible set.
function computePositions(
  components: ResearchComponent[],
  connections: ResearchProject['connections'],
): Map<string, { x: number; y: number }> {
  const terminalOutputIds = new Set(
    components
      .filter((component) => component.type === 'output')
      .filter((component) => !connections.some((edge) => edge.source === component.id))
      .map((component) => component.id),
  );

  const inside = components.filter((component) =>
    component.type === 'node' ||
    component.type === 'source' ||
    (component.type === 'output' && !terminalOutputIds.has(component.id)),
  );
  const outside = components.filter((component) =>
    component.type === 'input' ||
    (component.type === 'output' && terminalOutputIds.has(component.id)),
  );

  const corePositions = packWithoutOverlap(inside, new Map(), 0);
  const outerStartRadius = Math.max(1060, Math.sqrt(inside.length) * 210);
  const outerPositions = packWithoutOverlap(outside, corePositions, outerStartRadius);
  return new Map([...corePositions, ...outerPositions]);
}

function arrangeComponents(
  visibleComponents: ResearchComponent[],
  positions: Map<string, { x: number; y: number }>,
  typeLabels: TypeLabels,
): Node[] {
  return visibleComponents.map((component) => {
    const center = positions.get(component.id) ?? { x: 0, y: 0 };
    return {
      id: component.id,
      type: 'research' as const,
      position: { x: center.x - NODE_W / 2, y: center.y - NODE_H / 2 },
      style: { width: NODE_W, height: NODE_H },
      data: {
        title: component.title,
        description: component.description,
        componentType: component.type,
        typeLabel: typeLabels[component.type],
        status: component.status,
      },
      draggable: false,
      selectable: true,
    };
  });
}

function nearestHandles(
  source: { x: number; y: number },
  target: { x: number; y: number },
): { sourceHandle: string; targetHandle: string } {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  if (Math.abs(dx) / NODE_W > Math.abs(dy) / NODE_H) {
    return dx >= 0
      ? { sourceHandle: 'source-right', targetHandle: 'target-left' }
      : { sourceHandle: 'source-left', targetHandle: 'target-right' };
  }
  return dy >= 0
    ? { sourceHandle: 'source-bottom', targetHandle: 'target-top' }
    : { sourceHandle: 'source-top', targetHandle: 'target-bottom' };
}
function AppContent() {
  const [raw, setRaw] = useState<RawProject | null>(null);
  const [strings, setStrings] = useState<{ en: I18n; ko: I18n } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lang, setLang] = useState<'en' | 'ko'>(() =>
    localStorage.getItem('research-atlas-lang') === 'ko' ? 'ko' : 'en',
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem('research-atlas-theme') === 'dark' ? 'dark' : 'light',
  );
  const [panel, setPanel] = useState<'explore' | 'sources' | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [interacting, setInteracting] = useState(false);
  const interactingRef = useRef(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('research-atlas-theme', theme);
  }, [theme]);

  const t = strings?.[lang] ?? null;
  const project = useMemo(
    () => raw && t ? resolveProject(raw, t) : null,
    [raw, t],
  );

  // The panel holds the id, not the component, so it re-resolves from the
  // (re-translated) project and follows language switches while open.
  const selected = useMemo(
    () => project?.components.find((item) => item.id === selectedId) ?? null,
    [project, selectedId],
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem('research-atlas-lang', lang);
    if (t) document.title = t.ui.brand;
  }, [lang, t]);

  useEffect(() => {
    let active = true;
    const base = import.meta.env.BASE_URL;
    Promise.all([
      loadProject(`${base}${PROJECT_FILE}`),
      loadI18n(`${base}i18n/en.json`),
      loadI18n(`${base}i18n/ko.json`),
    ])
      .then(([data, en, ko]) => {
        if (!active) return;
        setRaw(data);
        setStrings({ en, ko });
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const visibleComponents = useMemo(() => {
    if (!project) return [];
    return project.components.filter((component) => {
      const matchesFilter = filter === 'all' || component.type === filter;
      const sourceText = component.sourceIds.map((id) =>
        project.sources.find((source) => source.id === id)?.title ?? '',
      ).join(' ');
      const matchesQuery = `${component.title} ${component.description} ${sourceText}`
        .toLowerCase().includes(query.toLowerCase());
      return matchesFilter && matchesQuery;
    });
  }, [project, filter, query]);

  // Card centers come straight from the cached positions (position + NODE_W/2).
  const positions = useMemo(
    () => project
      ? computePositions(project.components, project.connections)
      : new Map<string, { x: number; y: number }>(),
    [project],
  );

  const nodes: Node[] = useMemo(
    () => project
      ? arrangeComponents(visibleComponents, positions, t!.ui.typeLabels)
      : [],
    [project, t, visibleComponents, positions],
  );

  const visibleIds = useMemo(() => new Set(nodes.map((node) => node.id)), [nodes]);
  // Edge descriptors are static per project; per keystroke we only filter.
  const allEdges: Edge[] = useMemo(() => (project?.connections ?? [])
    .map((edge) => {
      const handles = nearestHandles(positions.get(edge.source)!, positions.get(edge.target)!);
      return ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: handles.sourceHandle,
      targetHandle: handles.targetHandle,
      label: t?.ui.relationships[edge.relationship] ?? edge.relationship,
      type: 'default',
      animated: false,
      selectable: false,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 18,
        height: 18,
        color: edge.relationship === 'supports' ? '#269b70'
          : edge.relationship === 'contradicts' ? '#d45a62'
          : edge.relationship === 'references' ? '#4387d7' : '#9674d4',
      },
      style: { strokeWidth: 2.45, stroke: edge.relationship === 'supports' ? '#269b70'
        : edge.relationship === 'contradicts' ? '#d45a62'
        : edge.relationship === 'references' ? '#4387d7' : '#9674d4' },
      labelStyle: { fill: 'var(--text)', fontSize: 10, fontWeight: 650 },
      labelBgStyle: { fill: 'var(--panel)', fillOpacity: 0.96 },
    }); }), [project, positions, t]);

  const edges: Edge[] = useMemo(
    () => allEdges.filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)),
    [allEdges, visibleIds],
  );

  // Hover/press focus: highlight the immediate neighbourhood and lift it above
  // the dimmed rest. Hovering a node lights up its edges and neighbours; hovering
  // an edge lights up only its two endpoints. Selection is the fallback so touch
  // devices and an open details panel keep their neighbourhood lit.
  // While the user pans or zooms, park the interactive extras: no hover-driven
  // re-renders, no opacity transitions, no dimming. onMoveEnd always follows
  // onMoveStart in React Flow, so the state can never get stuck.
  const onMoveStart = useCallback(() => {
    interactingRef.current = true;
    setInteracting(true);
  }, []);
  const onMoveEnd = useCallback(() => {
    interactingRef.current = false;
    setInteracting(false);
  }, []);

  const focusId = hoverId ?? selected?.id ?? null;
  const highlight = useMemo(() => {
    if (!focusId) return { nodes, edges };
    const focusNode = nodes.find((node) => node.id === focusId);
    const focusEdge = edges.find((edge) => edge.id === focusId);
    const nodeIds = new Set<string>();
    const edgeIds = new Set<string>();
    if (focusNode) {
      nodeIds.add(focusNode.id);
      edges.forEach((edge) => {
        if (edge.source === focusNode.id || edge.target === focusNode.id) {
          nodeIds.add(edge.source === focusNode.id ? edge.target : edge.source);
          edgeIds.add(edge.id);
        }
      });
    } else if (focusEdge) {
      nodeIds.add(focusEdge.source);
      nodeIds.add(focusEdge.target);
      edgeIds.add(focusEdge.id);
    } else {
      return { nodes, edges };
    }
    return {
      // No zIndex here: raising a node reorders its DOM element, which fires
      // mouseleave/mouseenter under a still pointer and loops the highlight
      // ~1000x/s (WCAG 2.3.1). The .focus/.neighbour classes lift it visually.
      nodes: nodes.map((node) => nodeIds.has(node.id)
        ? { ...node, className: node.id === focusId ? 'focus' : 'neighbour' }
        : { ...node, className: 'dimmed' }),
      edges: edges.map((edge) => edgeIds.has(edge.id)
        ? { ...edge, className: 'edge-focus' }
        : { ...edge, className: 'dimmed' }),
    };
  }, [focusId, nodes, edges]);

  const onNodeClick: NodeMouseHandler = useCallback((_event, node) => {
    setSelectedId(node.id);
  }, []);

  const selectedSources = useMemo(() => {
    if (!selected || !project) return [];
    return selected.sourceIds.map((id) => project.sources.find((source) => source.id === id))
      .filter((source): source is Source => Boolean(source));
  }, [selected, project]);

  const related = useMemo(() => {
    if (!selected || !project) return [];
    const connectedIds = project.connections
      .filter((edge) => edge.source === selected.id || edge.target === selected.id)
      .map((edge) => edge.source === selected.id ? edge.target : edge.source);
    return project.components.filter((component) => connectedIds.includes(component.id));
  }, [selected, project]);

  const matchingSources = (project?.sources ?? []).filter((source) =>
    `${source.title} ${source.authors.join(' ')} ${source.tags.join(' ')}`
      .toLowerCase().includes(query.toLowerCase()),
  );

  // Before the language files arrive there is nothing to translate yet; the
  // flash is brief and any load error surfaces here in English.
  if (!t) {
    return (
      <div className="app-shell">
        <main className="main-area">
          <div className="center-state">
            {error
              ? <><Info size={22} /><strong>Unable to load the site</strong><p>{error}</p></>
              : loading ? '…' : <><Info size={22} /><strong>Unable to load the site</strong><p>{error || 'No content.'}</p></>}
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-shell">
        <main className="main-area">
          <div className="center-state error-state"><Info size={22} /><strong>{t.ui.loadErrorHeading}</strong><p>{error}</p></div>
        </main>
      </div>
    );
  }

  const togglePanel = (next: 'explore' | 'sources') => {
    setPanel((current) => current === next ? null : next);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Cloud size={19} /></div>
          <div><strong>{t.ui.brand}</strong></div>
        </div>
        <div className="topbar-actions">
          <button className={`toolbar-button ${panel === 'explore' ? 'active' : ''}`}
            onClick={() => togglePanel('explore')} aria-pressed={panel === 'explore'}>
            <Layers3 size={15} /> {t.ui.explore}
          </button>
          <button className={`toolbar-button ${panel === 'sources' ? 'active' : ''}`}
            onClick={() => togglePanel('sources')} aria-pressed={panel === 'sources'}>
            <BookOpen size={15} /> {t.ui.sources}
          </button>
          <button className="toolbar-button"
            onClick={() => setLang(lang === 'en' ? 'ko' : 'en')}>
            {lang === 'en' ? '한국어' : 'English'}
          </button>
          <button className="icon-button" title={theme === 'light' ? t.ui.toDark : t.ui.toLight}
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </header>

      <div className="workspace">
        {panel && <aside className="sidebar">
          <div className="panel-heading">
            <div><span className="eyebrow">{panel === 'explore' ? t.ui.mapNav : t.ui.referenceLibrary}</span>
              <h2>{panel === 'explore' ? t.ui.explore : t.ui.sources}</h2></div>
            <button className="icon-button" onClick={() => setPanel(null)} aria-label={t.ui.closePanel}><X size={16}/></button>
          </div>
          <label className="search-box">
            <Search size={15} />
            <input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={panel === 'sources' ? t.ui.searchSources : t.ui.searchComponents} />
            {query && <button onClick={() => setQuery('')} aria-label={t.ui.clearSearch}><X size={14} /></button>}
          </label>
          {panel === 'explore' ? <>
            <div className="filter-heading"><Filter size={14} /> {t.ui.showComponents}</div>
            {[
              ['all', t.ui.filterAll, project?.components.length ?? 0],
              ['input', t.ui.filterInputs, project?.components.filter((c) => c.type === 'input').length ?? 0],
              ['source', t.ui.filterSources, project?.components.filter((c) => c.type === 'source').length ?? 0],
              ['node', t.ui.filterNodes, project?.components.filter((c) => c.type === 'node').length ?? 0],
              ['output', t.ui.filterOutputs, project?.components.filter((c) => c.type === 'output').length ?? 0],
            ].map(([value, label, count]) => (
              <button key={value} className={`filter-item ${filter === value ? 'active' : ''}`}
                onClick={() => setFilter(String(value))}>
                <span>{label}</span><span className="count">{count}</span>
              </button>
            ))}
            <div className="sidebar-divider" />
            <p className="panel-help">{t.ui.panelHelp}</p>
          </> : <div className="source-list">
            {matchingSources.map((source) => (
              <button className="source-list-item" key={source.id}
                onClick={() => {
                  const owner = project?.components.find((component) => component.sourceIds.includes(source.id));
                  if (owner) setSelectedId(owner.id);
                }}>
                <FileText size={15} /><span>{source.title}</span>
              </button>
            ))}
            {!matchingSources.length && <p className="muted small">{t.ui.noMatchingSources}</p>}
          </div>}
          <div className="sidebar-footer">{t.ui.sidebarFooter}</div>
        </aside>}

        <main className="main-area">
          <div className={`canvas-wrap${interacting ? ' interacting' : ''}`}>
            <svg className="ambient-graphics" viewBox="0 0 1400 900" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <marker id="ambient-arrow" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                  <path d="M0 0 L7 3.5 L0 7" fill="none" stroke="var(--ambient-flow)" strokeWidth="1.1" />
                </marker>
              </defs>
              <g fill="none" stroke="var(--ambient-flow)" strokeWidth="1.35" strokeDasharray="5 10" markerEnd="url(#ambient-arrow)">
                <path d="M72 170 C145 96 215 112 280 178" />
                <path d="M1120 118 C1190 68 1280 92 1325 168" />
                <path d="M60 690 C132 620 194 644 252 716" />
                <path d="M1090 760 C1175 680 1260 696 1330 620" />
                <path d="M360 58 C408 20 470 28 512 68" />
                <path d="M910 842 C965 790 1034 800 1080 850" />
                <path d="M1285 390 C1332 350 1360 372 1380 420" />
              </g>
              <g fill="var(--ambient-dot)">
                <circle cx="95" cy="240" r="2.5"/><circle cx="126" cy="262" r="1.8"/>
                <circle cx="1290" cy="260" r="2.4"/><circle cx="1245" cy="290" r="1.7"/>
                <circle cx="300" cy="830" r="2.2"/><circle cx="340" cy="812" r="1.6"/>
                <circle cx="1030" cy="70" r="2.1"/><circle cx="1060" cy="92" r="1.5"/>
              </g>
            </svg>
            {!nodes.length ? <div className="center-state"><Search size={22} /><strong>{t.ui.noMatchesHeading}</strong><p>{t.ui.noMatchesHint}</p></div> :
              <ReactFlow key={filter + query + lang} nodes={highlight.nodes} edges={highlight.edges} nodeTypes={nodeTypes}
                onNodeClick={onNodeClick}
                onMoveStart={onMoveStart}
                onMoveEnd={onMoveEnd}
                onNodeMouseEnter={(_, node) => { if (!interactingRef.current) setHoverId(node.id); }}
                onNodeMouseLeave={() => setHoverId(null)}
                onEdgeMouseEnter={(_, edge) => { if (!interactingRef.current) setHoverId(edge.id); }}
                onEdgeMouseLeave={() => setHoverId(null)} fitView fitViewOptions={{ maxZoom: 1.08 }}
                nodesDraggable={false} nodesConnectable={false} elementsSelectable={true}
                panOnDrag zoomOnScroll zoomOnPinch minZoom={0.12} maxZoom={1.0}
                proOptions={{ hideAttribution: true }}>
                <Controls showInteractive={false} />
                <MiniMap pannable nodeColor={(node) => {
                  const type = (node.data as { componentType?: string }).componentType;
                  return type === 'input' ? '#4387d7' : type === 'output' ? '#269b70' : '#9674d4';
                }} />
              </ReactFlow>
            }
            <div className="map-hint">{t.ui.mapHint}</div>
          </div>
        </main>

        {selected && <aside className="details-panel">
          <div className="details-header"><div><span className="eyebrow">{t.ui.selectedEyebrow}</span><h2>{t.ui.detailsHeading}</h2></div>
            <button className="icon-button" onClick={() => setSelectedId(null)} aria-label={t.ui.closeDetails}><X size={17} /></button>
          </div>
          <div className="detail-content">
            <span className={`type-pill ${selected.type}`}>{t.ui.typeLabels[selected.type]}</span>
            <h3>{selected.title}</h3>
            <p className="detail-description">{selected.description || t.ui.noDescription}</p>
            {selected.status && <div className="detail-section"><h4>{t.ui.headingStatus}</h4><p>{selected.status}</p></div>}
            {selected.evidenceSummary && <div className="detail-section"><h4>{t.ui.headingEvidence}</h4><p>{selected.evidenceSummary}</p></div>}
            {selected.confidence && <div className="detail-section"><h4>{t.ui.headingConfidence}</h4><p>{selected.confidence}</p></div>}
            <div className="detail-section"><h4>{t.ui.headingSources} ({selectedSources.length})</h4>
              {selectedSources.length ? selectedSources.map((source) => <SourceCard key={source.id} source={source} ui={t.ui} />)
                : <p className="muted small">{t.ui.noSourcesLinked}</p>}
            </div>
            <div className="detail-section"><h4>{t.ui.headingConnected} ({related.length})</h4>
              {related.length ? related.map((item) => <button className="related-item" key={item.id}
                onClick={() => setSelectedId(item.id)}><span className={`related-dot ${item.type}`} />
                <span>{item.title}</span><span className="related-type">{t.ui.typeLabels[item.type]}</span></button>)
                : <p className="muted small">{t.ui.noConnected}</p>}
            </div>
          </div>
        </aside>}
      </div>
    </div>
  );
}

function SourceCard({ source, ui }: { source: Source; ui: Ui }) {
  return <div className="source-card">
    <div className="source-card-top"><FileText size={15} /><span>{source.sourceType}</span></div>
    <strong>{source.title}</strong>
    {source.authors.length > 0 && <p>{source.authors.join(', ')}</p>}
    {source.publicationDate && <p>{source.publicationDate}{source.publisher ? ` · ${source.publisher}` : ''}</p>}
    <p>{source.description}</p>
    {source.tags.length > 0 && <div className="tag-list">{source.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
    {source.notes && <div className="source-notes"><strong>{ui.researchNotes}</strong><p>{source.notes}</p></div>}
    <a href={source.url} target="_blank" rel="noreferrer">{ui.openSource} <ExternalLink size={13} /></a>
  </div>;
}

export default function App() {
  return <ReactFlowProvider><AppContent /></ReactFlowProvider>;
}

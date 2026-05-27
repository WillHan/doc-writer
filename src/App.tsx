import { useMemo, useState } from 'react'
import {
  Braces,
  ChevronRight,
  Download,
  Eye,
  FileText,
  GripVertical,
  Map,
  PanelLeftClose,
  PanelLeftOpen,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import './App.css'

type ViewpointType =
  | 'attention'
  | 'pain'
  | 'identity'
  | 'belief'
  | 'proof'
  | 'story'
  | 'contrast'
  | 'solution'
  | 'action'
  | 'memory'

type ScoreKey = 'platform' | 'viewer' | 'coach' | 'article'

type SentenceOption = {
  id: string
  text: string
  selected: boolean
}

type PointNode = {
  id: string
  type: ViewpointType
  text: string
  pvca: string
  polarity: number
  wordPct: number
  parentId?: string
  childrenIds: string[]
  sentences: SentenceOption[]
  selected: boolean
}

type Skeleton = {
  id: string
  rootId: string
  targetTimeSec: number
  nodes: Record<string, PointNode>
}

type InputVector = {
  seedIdea: string
  goal: string
  targetTimeSec: number
  tasteProfile: string
  platformConfig: string
  viewerConfig: string
}

type Tab = 'design' | 'markup' | 'birdseye'

const colors: Record<ViewpointType, string> = {
  attention: '#ff3b30',
  pain: '#ff4f88',
  identity: '#8b5cf6',
  belief: '#facc15',
  proof: '#2563eb',
  story: '#a855f7',
  contrast: '#fb7185',
  solution: '#10b981',
  action: '#fb923c',
  memory: '#22c55e',
}

const labels: Record<ViewpointType, string> = {
  attention: 'Cover Story',
  pain: 'Opinion',
  identity: 'Interview',
  belief: 'Quick Hit',
  proof: 'Data Story',
  story: 'Deep Dive',
  contrast: 'Contrast',
  solution: 'Toolkit',
  action: 'Action',
  memory: 'Community Pick',
}

const scoreLabels: Record<ScoreKey, string> = {
  platform: 'Platform',
  viewer: 'Viewer',
  coach: 'Coach',
  article: 'Article',
}

const defaults: InputVector = {
  seedIdea: 'AI writing fails because it drafts before it understands structure.',
  goal: 'Help solo founders turn rough ideas into platform-ready article skeletons.',
  targetTimeSec: 60,
  tasteProfile: 'Bold, curious, rhythmic, sophisticated, low fluff.',
  platformConfig: 'LinkedIn: strong hook, useful framework, honest CTA.',
  viewerConfig: 'Solo founders using AI tools; likes surprise, clarity, and action.',
}

const orderedTypes: ViewpointType[] = [
  'attention',
  'story',
  'belief',
  'pain',
  'identity',
  'proof',
  'solution',
  'memory',
  'action',
]

function meta(platform: number, viewer: number, coach: number, article: number, note: string) {
  return [
    `${platform}:hook_fit=${note};limit_fit=clean`,
    `${viewer}:surprise=high;blame=low`,
    `${coach}:taste=toneme rhythm;rule=prefer precise metaphors`,
    `${article}:cohesion=strong;voi=practical`,
  ].join('|')
}

function generateSkeleton(input: InputVector): Skeleton {
  const rootId = 'p0'
  const nodes: Record<string, PointNode> = {
    [rootId]: {
      id: rootId,
      type: 'attention',
      text: input.seedIdea,
      pvca: meta(91, 88, 84, 94, 'root idea'),
      polarity: 0.2,
      wordPct: 100,
      childrenIds: [],
      selected: true,
      sentences: [{ id: 's0', text: input.seedIdea, selected: true }],
    },
  }

  orderedTypes.forEach((type, index) => {
    const id = `p${index + 1}`
    const parentId = index < 5 ? rootId : `p${index - 3}`
    const textByType: Record<ViewpointType, string> = {
      attention: `Hook: ${input.seedIdea}`,
      story: 'The creator moves from blank page to visible flavor map.',
      belief: 'A useful article is a path through selectable points.',
      pain: 'Draft-first writing hides the real structural choices.',
      identity: 'You are not missing talent; you are missing taste controls.',
      proof: 'Every point carries PVCA metadata and sentence variants.',
      solution: 'Pick points, tune word share, then export clean Markdown.',
      memory: 'Toneme turns voice DNA into a logical tree.',
      action: 'Start with the idea, then build the rhythm around it.',
      contrast: 'Linear drafts blur taste; trees expose it.',
    }
    const text = textByType[type]

    nodes[id] = {
      id,
      type,
      text,
      pvca: meta(82 + index, 80 + index, 76 + index, 85 + index, labels[type]),
      polarity: Number((-0.35 + index * 0.1).toFixed(2)),
      wordPct: index < 5 ? 20 : 50,
      parentId,
      childrenIds: [],
      selected: index < 4,
      sentences: [
        { id: `${id}s1`, text, selected: true },
        { id: `${id}s2`, text: `${labels[type]} variant: ${input.goal}`, selected: false },
        { id: `${id}s3`, text: `Shorter Toneme: ${text.replace(/^Hook: /, '')}`, selected: false },
      ],
    }
  })

  Object.values(nodes).forEach((node) => {
    if (node.parentId) nodes[node.parentId].childrenIds.push(node.id)
  })

  return {
    id: `toneme_${Date.now().toString(36)}`,
    rootId,
    targetTimeSec: input.targetTimeSec,
    nodes,
  }
}

function parsePvca(value: string) {
  const keys: ScoreKey[] = ['platform', 'viewer', 'coach', 'article']
  return Object.fromEntries(
    value.split('|').map((chunk, index) => {
      const [score, detail = ''] = chunk.split(':')
      return [
        keys[index],
        {
          score: Number(score) || 0,
          details: detail.split(';').filter(Boolean),
        },
      ]
    }),
  ) as Record<ScoreKey, { score: number; details: string[] }>
}

function selectedSentence(node: PointNode) {
  return node.sentences.find((sentence) => sentence.selected) ?? node.sentences[0]
}

function selectedNodes(skeleton: Skeleton) {
  return Object.values(skeleton.nodes).filter((node) => node.selected)
}

function selectedChildren(skeleton: Skeleton, parentId: string) {
  return skeleton.nodes[parentId].childrenIds.map((id) => skeleton.nodes[id]).filter((node) => node.selected)
}

function exportMarkdown(skeleton: Skeleton) {
  return [
    '---',
    `toneme_id: "${skeleton.id}"`,
    `target_time_sec: ${skeleton.targetTimeSec}`,
    `selected_points: ${selectedNodes(skeleton).length}`,
    '---',
    '',
    ...selectedNodes(skeleton).map((node, index) =>
      [
        `## ${index + 1}. ${labels[node.type]}`,
        `<!-- point:${node.id}; type:${node.type}; wordPct:${node.wordPct}; pvca:${node.pvca} -->`,
        selectedSentence(node)?.text ?? node.text,
        '',
      ].join('\n'),
    ),
  ].join('\n')
}

function minimalJson(skeleton: Skeleton) {
  const keep = new Set(selectedNodes(skeleton).map((node) => node.id))
  const nodes = Object.fromEntries(
    Object.entries(skeleton.nodes)
      .filter(([id]) => keep.has(id))
      .map(([id, node]) => [
        id,
        {
          ...node,
          childrenIds: node.childrenIds.filter((childId) => keep.has(childId)),
          sentences: node.sentences.filter((sentence) => sentence.selected),
        },
      ]),
  )
  return JSON.stringify({ ...skeleton, nodes }, null, 2)
}

function downloadText(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const [input, setInput] = useState(defaults)
  const [skeleton, setSkeleton] = useState(() => generateSkeleton(defaults))
  const [leftOpen, setLeftOpen] = useState(true)
  const [focusId, setFocusId] = useState(skeleton.rootId)
  const [hoverId, setHoverId] = useState(skeleton.rootId)
  const [activeTab, setActiveTab] = useState<Tab>('design')
  const focus = skeleton.nodes[focusId] ?? skeleton.nodes[skeleton.rootId]
  const hover = skeleton.nodes[hoverId] ?? focus
  const root = skeleton.nodes[skeleton.rootId]
  const sourceCards = Object.values(skeleton.nodes).filter((node) => node.id !== skeleton.rootId)
  const composition = selectedChildren(skeleton, skeleton.rootId)
  const markdown = useMemo(() => exportMarkdown(skeleton), [skeleton])
  const pvca = parsePvca(hover.pvca)

  function patchNode(id: string, patch: Partial<PointNode>) {
    setSkeleton((current) => ({
      ...current,
      nodes: {
        ...current.nodes,
        [id]: { ...current.nodes[id], ...patch },
      },
    }))
  }

  function toggleSelected(id: string, selected = !skeleton.nodes[id].selected) {
    if (id === skeleton.rootId) return
    patchNode(id, { selected })
  }

  function selectSentence(nodeId: string, sentenceId: string) {
    patchNode(nodeId, {
      sentences: skeleton.nodes[nodeId].sentences.map((sentence) => ({
        ...sentence,
        selected: sentence.id === sentenceId,
      })),
    })
  }

  function handleDrop(selected: boolean, event: React.DragEvent) {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain')
    if (id && skeleton.nodes[id]) toggleSelected(id, selected)
  }

  function updateWordPct(id: string, wordPct: number) {
    const siblings = composition.filter((node) => node.id !== id)
    const remaining = Math.max(0, 100 - wordPct)
    const share = siblings.length ? Math.round(remaining / siblings.length) : 0
    setSkeleton((current) => ({
      ...current,
      nodes: Object.fromEntries(
        Object.entries(current.nodes).map(([nodeId, node]) => [
          nodeId,
          nodeId === id
            ? { ...node, wordPct }
            : siblings.some((sibling) => sibling.id === nodeId)
              ? { ...node, wordPct: share }
              : node,
        ]),
      ) as Record<string, PointNode>,
    }))
  }

  function importJson(file?: File) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Skeleton
        if (!parsed.nodes || !parsed.rootId) throw new Error('Invalid Toneme JSON')
        setSkeleton(parsed)
        setFocusId(parsed.rootId)
        setHoverId(parsed.rootId)
      } catch {
        window.alert('Import failed: invalid Toneme JSON.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <main className={leftOpen ? 'app-shell' : 'app-shell left-collapsed'}>
      <header className="topbar">
        <div className="brand-mark">T</div>
        <div className="brand-copy">
          <h1>Toneme</h1>
          <p>The DNA of your voice.</p>
        </div>
        <div className="mode-title">
          <strong>Flavor Builder</strong>
          <span>{root.text}</span>
        </div>
        <div className="top-actions">
          <button type="button">
            <Save size={16} />
            Save Draft
          </button>
          <button type="button">
            <Eye size={16} />
            Preview
          </button>
          <button className="publish-button" type="button" onClick={() => downloadText('toneme.md', markdown, 'text/markdown')}>
            Publish Flavor
          </button>
        </div>
      </header>

      {leftOpen && (
        <aside className="left-panel">
          <section className="flavor-profile">
            <div className="avatar">◕</div>
            <div>
              <span>Flavor Profile</span>
              <strong>Bold & Curious</strong>
              <p>Surprising, insightful, and a little irreverent.</p>
            </div>
          </section>

          <section className="property-card">
            <div className="panel-heading">
              <strong>Properties</strong>
              <button type="button" onClick={() => setLeftOpen(false)} aria-label="Collapse properties">
                <PanelLeftClose size={16} />
              </button>
            </div>
            <label>
              <span>Idea</span>
              <textarea value={input.seedIdea} onChange={(event) => setInput({ ...input, seedIdea: event.target.value })} />
            </label>
            <label>
              <span>Goal</span>
              <textarea value={input.goal} onChange={(event) => setInput({ ...input, goal: event.target.value })} />
            </label>
            <div className="mini-grid">
              <label>
                <span>Time</span>
                <input
                  type="number"
                  value={input.targetTimeSec}
                  onChange={(event) => setInput({ ...input, targetTimeSec: Number(event.target.value) })}
                />
              </label>
              <label>
                <span>Taste</span>
                <input value={input.tasteProfile} onChange={(event) => setInput({ ...input, tasteProfile: event.target.value })} />
              </label>
            </div>
            <button
              className="generate-button"
              type="button"
              onClick={() => {
                const next = generateSkeleton(input)
                setSkeleton(next)
                setFocusId(next.rootId)
                setHoverId(next.rootId)
              }}
            >
              <Sparkles size={16} />
              Generate Toneme
            </button>
          </section>

          <section className="property-card">
            <strong>Flavor Legend</strong>
            {Object.entries(labels).slice(0, 8).map(([type, label]) => (
              <div className="legend-row" key={type}>
                <i style={{ background: colors[type as ViewpointType] }} />
                <span>{label}</span>
                <em>{type}</em>
              </div>
            ))}
          </section>
        </aside>
      )}

      {!leftOpen && (
        <button className="open-left" type="button" onClick={() => setLeftOpen(true)} aria-label="Open properties">
          <PanelLeftOpen size={18} />
        </button>
      )}

      <section className="tree-panel">
        <div className="xpath">
          <button type="button" onClick={() => setFocusId(skeleton.rootId)}>
            Idea
          </button>
          <ChevronRight size={14} />
          <button type="button">{labels[focus.type]}</button>
          <ChevronRight size={14} />
          <span>{focus.id}</span>
        </div>

        <div className="tree-header">
          <div>
            <h2>Your Toneme Tree</h2>
            <p>Drag cards into the design view. Selected source nodes stay flagged.</p>
          </div>
          <span>{Object.keys(skeleton.nodes).length} points · ~{Math.round(skeleton.targetTimeSec / 60)} min read</span>
        </div>

        <div className="tree-list" onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleDrop(false, event)}>
          <PointCard node={root} depth={0} active={focusId === root.id} onFocus={setFocusId} onHover={setHoverId} />
          {sourceCards.map((node, index) => (
            <PointCard
              key={node.id}
              node={node}
              depth={node.parentId === skeleton.rootId ? 1 : 2}
              index={index + 1}
              active={focusId === node.id}
              onFocus={setFocusId}
              onHover={setHoverId}
              onToggle={() => toggleSelected(node.id)}
            />
          ))}
        </div>
      </section>

      <aside className="design-panel" onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleDrop(true, event)}>
        <div className="panel-heading preview-heading">
          <div>
            <strong>Preview</strong>
            <span>{activeTab}</span>
          </div>
          <div className="tab-group">
            <button
              aria-label="Design view"
              className={activeTab === 'design' ? 'active' : ''}
              type="button"
              onClick={() => setActiveTab('design')}
            >
              <FileText size={16} />
            </button>
            <button
              aria-label="Markup view"
              className={activeTab === 'markup' ? 'active' : ''}
              type="button"
              onClick={() => setActiveTab('markup')}
            >
              <Braces size={16} />
            </button>
            <button
              aria-label="Bird's-eye view"
              className={activeTab === 'birdseye' ? 'active' : ''}
              type="button"
              onClick={() => setActiveTab('birdseye')}
            >
              <Map size={16} />
            </button>
          </div>
        </div>

        {activeTab === 'design' && (
          <section className="composition-view">
            <article className="hero-point" style={{ '--flavor': colors[root.type] } as React.CSSProperties}>
              <span>Level 1 · Parent Point</span>
              <h2>{root.text}</h2>
              <p>{input.goal}</p>
            </article>

            <div className="composition-grid">
              {composition.map((node) => (
                <article
                  key={node.id}
                  className="composition-card"
                  draggable
                  onDragStart={(event) => event.dataTransfer.setData('text/plain', node.id)}
                  onMouseEnter={() => setHoverId(node.id)}
                  onClick={() => {
                    setFocusId(node.id)
                    setHoverId(node.id)
                  }}
                  style={{ '--flavor': colors[node.type], '--span': Math.max(1, Math.round(node.wordPct / 20)) } as React.CSSProperties}
                >
                  <div>
                    <span>{labels[node.type]}</span>
                    <button type="button" onClick={() => toggleSelected(node.id, false)} aria-label="Remove from design">
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <h3>{node.text}</h3>
                  <p>{selectedSentence(node)?.text}</p>
                  <label>
                    <span>{node.wordPct}% word share</span>
                    <input
                      type="range"
                      min="5"
                      max="80"
                      value={node.wordPct}
                      onChange={(event) => updateWordPct(node.id, Number(event.target.value))}
                    />
                  </label>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'markup' && <pre className="markup-view">{markdown}</pre>}

        {activeTab === 'birdseye' && (
          <section className="selected-map">
            {selectedNodes(skeleton).map((node, index) => (
              <button
                key={node.id}
                type="button"
                className="map-node"
                onClick={() => setFocusId(node.id)}
                style={
                  {
                    '--flavor': colors[node.type],
                    '--x': `${14 + (index % 4) * 24}%`,
                    '--y': `${14 + Math.floor(index / 4) * 24}%`,
                  } as React.CSSProperties
                }
              >
                {index + 1}
              </button>
            ))}
          </section>
        )}

        <section className="sentence-pane">
          <div className="panel-heading">
            <div>
              <strong>Sentences</strong>
              <span>{labels[hover.type]} · {hover.id}</span>
            </div>
          </div>
          {hover.sentences.map((sentence) => (
            <button
              key={sentence.id}
              className={sentence.selected ? 'sentence active' : 'sentence'}
              type="button"
              onClick={() => selectSentence(hover.id, sentence.id)}
            >
              <GripVertical size={14} />
              <span>{sentence.text}</span>
            </button>
          ))}
        </section>

        <section className="inspector-strip">
          <strong>{labels[hover.type]} metadata</strong>
          <div className="score-row">
            {(Object.keys(scoreLabels) as ScoreKey[]).map((key) => (
              <div key={key}>
                <span>{scoreLabels[key]}</span>
                <b>{pvca[key]?.score ?? 0}</b>
              </div>
            ))}
          </div>
          <div className="export-row">
            <button type="button" onClick={() => downloadText('toneme.json', minimalJson(skeleton), 'application/json')}>
              <Download size={16} />
              JSON
            </button>
            <button type="button" onClick={() => downloadText('toneme.md', markdown, 'text/markdown')}>
              <Download size={16} />
              Markdown
            </button>
            <label className="upload-button">
              <Upload size={16} />
              Import
              <input type="file" accept="application/json" onChange={(event) => importJson(event.target.files?.[0])} />
            </label>
          </div>
        </section>
      </aside>
    </main>
  )
}

function PointCard({
  node,
  depth,
  index = 1,
  active,
  onFocus,
  onHover,
  onToggle,
}: {
  node: PointNode
  depth: number
  index?: number
  active: boolean
  onFocus: (id: string) => void
  onHover: (id: string) => void
  onToggle?: () => void
}) {
  return (
    <article
      className={`source-card ${active ? 'active' : ''} ${node.selected ? 'selected' : ''}`}
      draggable={node.id !== 'p0'}
      onDragStart={(event) => event.dataTransfer.setData('text/plain', node.id)}
      onMouseEnter={() => onHover(node.id)}
      onClick={() => onFocus(node.id)}
      style={{ '--flavor': colors[node.type], '--depth': depth } as React.CSSProperties}
    >
      <div className="nest-line" />
      <GripVertical size={16} />
      <b>{index}</b>
      <div>
        <span>{labels[node.type]}</span>
        <strong>{node.text}</strong>
      </div>
      <em>{Math.max(1, Math.round(node.wordPct * 0.12))} min read</em>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onToggle?.()
        }}
      >
        {node.selected ? 'Selected' : 'Select'}
      </button>
    </article>
  )
}

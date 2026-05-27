import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Braces,
  ClipboardList,
  Download,
  FileDown,
  GitBranch,
  Lightbulb,
  Map,
  PenLine,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  Upload,
} from 'lucide-react'
import './App.css'

type ViewpointType =
  | 'attention_viewpoint'
  | 'pain_viewpoint'
  | 'identity_viewpoint'
  | 'belief_viewpoint'
  | 'proof_viewpoint'
  | 'story_viewpoint'
  | 'contrast_viewpoint'
  | 'solution_viewpoint'
  | 'action_viewpoint'
  | 'memory_viewpoint'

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
  pvca_meta: string
  polarity: {
    is_positive: boolean
    weight: number
  }
  children_ids: string[]
  sentences: SentenceOption[]
  selected: boolean
}

type Skeleton = {
  skeleton_id: string
  constraints: {
    target_time_sec: number
    target_polarity: number
    polarity_threshold: number
    word_budget: number
    max_depth: number
  }
  root_id: string
  nodes: Record<string, PointNode>
}

type CoachEntry = {
  id: string
  action: string
  original: string
  next: string
  inferred_rule: string
  count: number
}

type InputVector = {
  seedIdea: string
  goal: string
  targetTimeSec: number
  targetPolarity: number
  tasteProfile: string
  platformConfig: string
  viewerConfig: string
  template: string
}

const scoreLabels: Record<ScoreKey, string> = {
  platform: 'Platform',
  viewer: 'Viewer',
  coach: 'Coach',
  article: 'Article',
}

const scoreOrder: ScoreKey[] = ['platform', 'viewer', 'coach', 'article']

const viewpointLabels: Record<ViewpointType, string> = {
  attention_viewpoint: 'Attention',
  pain_viewpoint: 'Pain',
  identity_viewpoint: 'Identity',
  belief_viewpoint: 'Belief',
  proof_viewpoint: 'Proof',
  story_viewpoint: 'Story',
  contrast_viewpoint: 'Contrast',
  solution_viewpoint: 'Solution',
  action_viewpoint: 'Action',
  memory_viewpoint: 'Memory',
}

const defaults: InputVector = {
  seedIdea: 'AI writing fails because it drafts before it understands structure.',
  goal: 'Help solo founders turn rough ideas into platform-ready article skeletons.',
  targetTimeSec: 60,
  targetPolarity: 0.2,
  tasteProfile: 'Sharp, practical, founder-led, low fluff, high clarity.',
  platformConfig: 'LinkedIn: clear hook, useful framework, no fake urgency.',
  viewerConfig: 'Solo founders using AI tools; likes surprising diagnosis and actionable next step.',
  template: 'Attention -> Pain -> Belief -> Proof -> Solution -> Action',
}

const initialCoachLedger: CoachEntry[] = [
  {
    id: 'coach_1',
    action: 'edit',
    original: 'AI writing is bad.',
    next: 'AI writing fails when it drafts before it thinks.',
    inferred_rule: 'Prefer precise diagnosis over generic complaint',
    count: 3,
  },
  {
    id: 'coach_2',
    action: 'sentence_swap',
    original: 'Use better prompts.',
    next: 'Separate skeleton design from final wording.',
    inferred_rule: 'Prefer structural advice over prompt tips',
    count: 2,
  },
]

const templateTypes: ViewpointType[] = [
  'attention_viewpoint',
  'pain_viewpoint',
  'belief_viewpoint',
  'proof_viewpoint',
  'solution_viewpoint',
  'action_viewpoint',
]

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function makeMeta(
  platform: number,
  viewer: number,
  coach: number,
  article: number,
  role: string,
  input: InputVector,
  coachLedger: CoachEntry[],
) {
  const coachRule = coachLedger[0]?.inferred_rule ?? 'No historical rule yet'
  return [
    `${platform.toFixed(2)}:hook_fit=${role};platform_rule=${input.platformConfig}`,
    `${viewer.toFixed(2)}:resonance=${input.viewerConfig};avoidance=low blame`,
    `${coach.toFixed(2)}:taste=${input.tasteProfile};rule=${coachRule}`,
    `${article.toFixed(2)}:cohesion=ties to seed idea;voi=practical next step`,
  ].join('|')
}

function generateSkeleton(input: InputVector, coachLedger: CoachEntry[]): Skeleton {
  const wordBudget = Math.round(input.targetTimeSec * 2.5)
  const targetLeaves = Math.max(2, Math.round(wordBudget / 15))
  const maxDepth = clamp(Math.ceil(Math.log(targetLeaves) / Math.log(2)) + 1, 2, 4)
  const polarityBias = input.targetPolarity
  const nodes: Record<string, PointNode> = {}

  const rootId = 'pt_root'
  nodes[rootId] = {
    id: rootId,
    type: 'attention_viewpoint',
    text: input.seedIdea,
    pvca_meta: makeMeta(0.88, 0.86, 0.82, 0.93, 'root hook clarity', input, coachLedger),
    polarity: { is_positive: polarityBias >= 0, weight: polarityBias },
    children_ids: [],
    sentences: [
      {
        id: 's_root_1',
        text: input.seedIdea,
        selected: true,
      },
    ],
    selected: true,
  }

  templateTypes.forEach((type, index) => {
    const id = `pt_${index + 1}`
    const weight = clamp(polarityBias + (index - 2) * 0.12, -1, 1)
    const textByType: Record<ViewpointType, string> = {
      attention_viewpoint: `Hook: ${input.seedIdea}`,
      pain_viewpoint: 'The real failure is starting from sentences instead of points.',
      identity_viewpoint: 'You are not a bad writer; you are missing a navigable structure.',
      belief_viewpoint: 'A useful article is a selected path through a decision tree.',
      proof_viewpoint: 'Every point can be scored against platform, viewer, coach, and article fit.',
      story_viewpoint: 'The creator moves from messy notes to a controlled skeleton.',
      contrast_viewpoint: 'Draft-first writing hides choices; skeleton-first writing exposes them.',
      solution_viewpoint: 'Generate points, inspect scores, pick sentences, export Markdown.',
      action_viewpoint: 'Start with target time and let it bound the tree.',
      memory_viewpoint: 'Skeleton first, decoration second.',
    }
    nodes[id] = {
      id,
      type,
      text: textByType[type],
      pvca_meta: makeMeta(
        0.82 + index * 0.02,
        0.8 + index * 0.025,
        0.76 + index * 0.02,
        0.84 + index * 0.018,
        viewpointLabels[type],
        input,
        coachLedger,
      ),
      polarity: { is_positive: weight >= 0, weight },
      children_ids: [],
      sentences: [
        {
          id: `s_${index + 1}_1`,
          text: textByType[type],
          selected: true,
        },
        {
          id: `s_${index + 1}_2`,
          text: `${viewpointLabels[type]} variant: ${input.goal}`,
          selected: false,
        },
      ],
      selected: true,
    }
  })

  nodes[rootId].children_ids = ['pt_1', 'pt_2', 'pt_3']
  nodes.pt_2.children_ids = ['pt_4', 'pt_5']
  nodes.pt_5.children_ids = ['pt_6']

  return {
    skeleton_id: `skel_${Date.now().toString(36)}`,
    constraints: {
      target_time_sec: input.targetTimeSec,
      target_polarity: input.targetPolarity,
      polarity_threshold: 0.8,
      word_budget: wordBudget,
      max_depth: maxDepth,
    },
    root_id: rootId,
    nodes,
  }
}

function parsePvca(meta: string) {
  const chunks = meta.split('|')
  return scoreOrder.reduce(
    (acc, key, index) => {
      const [score = '0', detail = ''] = (chunks[index] ?? '').split(':')
      acc[key] = {
        score: Number.parseFloat(score) || 0,
        details: detail
          .split(';')
          .map((entry) => entry.trim())
          .filter(Boolean)
          .map((entry) => {
            const [name, value] = entry.split('=')
            return { name: name || 'detail', value: value || entry }
          }),
      }
      return acc
    },
    {} as Record<ScoreKey, { score: number; details: { name: string; value: string }[] }>,
  )
}

function selectedSentence(node: PointNode) {
  return node.sentences.find((sentence) => sentence.selected) ?? node.sentences[0]
}

function collectDescendants(skeleton: Skeleton, id: string): string[] {
  const node = skeleton.nodes[id]
  if (!node) return []
  return [id, ...node.children_ids.flatMap((childId) => collectDescendants(skeleton, childId))]
}

function flattenSelected(skeleton: Skeleton, id = skeleton.root_id): PointNode[] {
  const node = skeleton.nodes[id]
  if (!node) return []
  const children = node.children_ids.flatMap((childId) => flattenSelected(skeleton, childId))
  return node.selected ? [node, ...children] : children
}

function exportMinimalJson(skeleton: Skeleton) {
  const selectedNodes = flattenSelected(skeleton)
  const selectedIds = new Set(selectedNodes.map((node) => node.id))
  const nodes = selectedNodes.reduce(
    (acc, node) => {
      acc[node.id] = {
        ...node,
        children_ids: node.children_ids.filter((id) => selectedIds.has(id)),
        sentences: node.sentences.filter((sentence) => sentence.selected),
      }
      return acc
    },
    {} as Record<string, PointNode>,
  )
  return JSON.stringify({ ...skeleton, nodes }, null, 2)
}

function exportMarkdown(skeleton: Skeleton) {
  const rows = flattenSelected(skeleton)
  const body = rows
    .map((node, index) => {
      const sentence = selectedSentence(node)
      return [
        `## ${index + 1}. ${viewpointLabels[node.type]}`,
        `<!-- node:${node.id}; type:${node.type}; pvca:${node.pvca_meta}; polarity:${node.polarity.weight} -->`,
        `> ${sentence?.text ?? node.text}`,
      ].join('\n')
    })
    .join('\n\n')

  return [
    '---',
    `skeleton_id: "${skeleton.skeleton_id}"`,
    `target_time_sec: ${skeleton.constraints.target_time_sec}`,
    `target_polarity: ${skeleton.constraints.target_polarity}`,
    `word_budget: ${skeleton.constraints.word_budget}`,
    '---',
    '',
    body,
  ].join('\n')
}

function App() {
  const [input, setInput] = useState<InputVector>(defaults)
  const [coachLedger, setCoachLedger] = useState<CoachEntry[]>(initialCoachLedger)
  const [skeleton, setSkeleton] = useState(() => generateSkeleton(defaults, initialCoachLedger))
  const [selectedNodeId, setSelectedNodeId] = useState(skeleton.root_id)
  const [activeScore, setActiveScore] = useState<ScoreKey>('platform')
  const selectedNode = skeleton.nodes[selectedNodeId] ?? skeleton.nodes[skeleton.root_id]
  const selectedMeta = parsePvca(selectedNode.pvca_meta)
  const selectedRows = useMemo(() => flattenSelected(skeleton), [skeleton])
  const selectedTime = selectedRows.reduce((sum, node) => {
    const sentence = selectedSentence(node)
    return sum + Math.max(1, Math.round((sentence?.text.split(/\s+/).length ?? 8) / 2.5))
  }, 0)

  function updateInput<K extends keyof InputVector>(key: K, value: InputVector[K]) {
    setInput((current) => ({ ...current, [key]: value }))
  }

  function regenerate() {
    const next = generateSkeleton(input, coachLedger)
    setSkeleton(next)
    setSelectedNodeId(next.root_id)
  }

  function selectSentence(nodeId: string, sentenceId: string) {
    setSkeleton((current) => ({
      ...current,
      nodes: {
        ...current.nodes,
        [nodeId]: {
          ...current.nodes[nodeId],
          sentences: current.nodes[nodeId].sentences.map((sentence) => ({
            ...sentence,
            selected: sentence.id === sentenceId,
          })),
        },
      },
    }))
    setCoachLedger((current) => [
      {
        id: `coach_${Date.now()}`,
        action: 'sentence_swap',
        original: current[0]?.original ?? 'previous sentence',
        next: skeleton.nodes[nodeId].sentences.find((sentence) => sentence.id === sentenceId)?.text ?? '',
        inferred_rule: 'Track selected sentence variants as taste feedback',
        count: 1,
      },
      ...current,
    ])
  }

  function deleteNode(nodeId: string) {
    if (nodeId === skeleton.root_id) return
    const descendants = new Set(collectDescendants(skeleton, nodeId))
    setSkeleton((current) => {
      const nodes = Object.fromEntries(
        Object.entries(current.nodes)
          .filter(([id]) => !descendants.has(id))
          .map(([id, node]) => [
            id,
            {
              ...node,
              children_ids: node.children_ids.filter((childId) => !descendants.has(childId)),
            },
          ]),
      ) as Record<string, PointNode>
      return { ...current, nodes }
    })
    setSelectedNodeId(skeleton.root_id)
    setCoachLedger((current) => [
      {
        id: `coach_${Date.now()}`,
        action: 'delete',
        original: skeleton.nodes[nodeId]?.text ?? nodeId,
        next: 'removed from selected structure',
        inferred_rule: `Avoid overusing ${viewpointLabels[skeleton.nodes[nodeId]?.type] ?? 'this'} point type`,
        count: 1,
      },
      ...current,
    ])
  }

  function moveNode(nodeId: string, direction: -1 | 1) {
    const parent = Object.values(skeleton.nodes).find((node) => node.children_ids.includes(nodeId))
    if (!parent) return
    const index = parent.children_ids.indexOf(nodeId)
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= parent.children_ids.length) return
    const children = [...parent.children_ids]
    ;[children[index], children[nextIndex]] = [children[nextIndex], children[index]]
    setSkeleton((current) => ({
      ...current,
      nodes: {
        ...current.nodes,
        [parent.id]: { ...parent, children_ids: children },
      },
    }))
  }

  function downloadText(filename: string, text: string, type = 'text/plain') {
    const blob = new Blob([text], { type })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  function importJson(file: File | undefined) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Skeleton
        if (!parsed.nodes || !parsed.root_id) throw new Error('Invalid skeleton')
        setSkeleton(parsed)
        setSelectedNodeId(parsed.root_id)
      } catch {
        window.alert('Import failed: invalid skeleton JSON.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <main className="app-shell">
      <aside className="setup-panel">
        <div className="brand-row">
          <GitBranch size={22} />
          <div>
            <h1>Article Skeleton Forge</h1>
            <p>{'Input vector + reusable rules -> selectable AST -> Markdown.'}</p>
          </div>
        </div>

        <label>
          <span>Seed idea</span>
          <textarea value={input.seedIdea} onChange={(event) => updateInput('seedIdea', event.target.value)} />
        </label>
        <label>
          <span>Goal</span>
          <textarea value={input.goal} onChange={(event) => updateInput('goal', event.target.value)} />
        </label>
        <div className="field-grid">
          <label>
            <span>Time</span>
            <input
              type="number"
              min="15"
              value={input.targetTimeSec}
              onChange={(event) => updateInput('targetTimeSec', Number(event.target.value))}
            />
          </label>
          <label>
            <span>Polarity</span>
            <input
              type="range"
              min="-1"
              max="1"
              step="0.1"
              value={input.targetPolarity}
              onChange={(event) => updateInput('targetPolarity', Number(event.target.value))}
            />
          </label>
        </div>
        <label>
          <span>Taste profile</span>
          <textarea value={input.tasteProfile} onChange={(event) => updateInput('tasteProfile', event.target.value)} />
        </label>
        <label>
          <span>Platform config</span>
          <textarea
            value={input.platformConfig}
            onChange={(event) => updateInput('platformConfig', event.target.value)}
          />
        </label>
        <label>
          <span>Viewer config</span>
          <textarea
            value={input.viewerConfig}
            onChange={(event) => updateInput('viewerConfig', event.target.value)}
          />
        </label>
        <label>
          <span>Template</span>
          <select value={input.template} onChange={(event) => updateInput('template', event.target.value)}>
            <option>{'Attention -> Pain -> Belief -> Proof -> Solution -> Action'}</option>
            <option>{'Pain -> Contrast -> Solution -> Action'}</option>
            <option>{'Attention -> Story -> Belief -> Memory'}</option>
          </select>
        </label>
        <button className="primary-action" type="button" onClick={regenerate}>
          <Sparkles size={18} />
          Generate AST
        </button>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Skeleton state</p>
            <h2>{skeleton.skeleton_id}</h2>
          </div>
          <div className="stat-strip">
            <span>{Object.keys(skeleton.nodes).length} nodes</span>
            <span>{skeleton.constraints.word_budget} words</span>
            <span>{selectedTime}s selected</span>
            <span>depth {skeleton.constraints.max_depth}</span>
          </div>
        </header>

        <div className="view-grid">
          <section className="view-panel focus-panel">
            <div className="panel-title">
              <Target size={17} />
              <span>Focus Tree</span>
            </div>
            <div className="focus-map">
              {[skeleton.root_id, ...skeleton.nodes[skeleton.root_id].children_ids].map((id) => {
                const node = skeleton.nodes[id]
                return (
                  <button
                    className={`point-node ${node.type.replace('_viewpoint', '')} ${id === selectedNodeId ? 'active' : ''}`}
                    key={id}
                    type="button"
                    onClick={() => setSelectedNodeId(id)}
                  >
                    <span>{viewpointLabels[node.type]}</span>
                    <strong>{node.text}</strong>
                  </button>
                )
              })}
              <div className="child-row">
                {selectedNode.children_ids.map((id) => {
                  const node = skeleton.nodes[id]
                  return (
                    <button
                      className={`point-node small ${node.type.replace('_viewpoint', '')}`}
                      key={id}
                      type="button"
                      onClick={() => setSelectedNodeId(id)}
                    >
                      <span>{viewpointLabels[node.type]}</span>
                      <strong>{node.text}</strong>
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          <section className="view-panel bird-panel">
            <div className="panel-title">
              <Map size={17} />
              <span>Bird's Eye</span>
            </div>
            <div className="topology">
              {Object.values(skeleton.nodes).map((node, index) => (
                <button
                  key={node.id}
                  type="button"
                  className={`topology-dot ${node.id === selectedNodeId ? 'active' : ''}`}
                  style={{ '--x': `${12 + (index % 4) * 26}%`, '--y': `${15 + Math.floor(index / 4) * 28}%` } as React.CSSProperties}
                  onClick={() => setSelectedNodeId(node.id)}
                  title={node.text}
                >
                  {node.polarity.is_positive ? '+' : '-'}
                </button>
              ))}
            </div>
          </section>

          <section className="view-panel sequence-panel">
            <div className="panel-title">
              <ClipboardList size={17} />
              <span>Article Sequence</span>
            </div>
            <div className="sequence-list">
              {selectedRows.map((node) => (
                <article className={node.id === selectedNodeId ? 'sequence-row active' : 'sequence-row'} key={node.id}>
                  <button type="button" onClick={() => setSelectedNodeId(node.id)}>
                    <span>{viewpointLabels[node.type]}</span>
                    <strong>{selectedSentence(node)?.text}</strong>
                  </button>
                  <div className="row-actions">
                    <button type="button" onClick={() => moveNode(node.id, -1)} aria-label="Move up">
                      ↑
                    </button>
                    <button type="button" onClick={() => moveNode(node.id, 1)} aria-label="Move down">
                      ↓
                    </button>
                    <button type="button" onClick={() => deleteNode(node.id)} aria-label="Delete node">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </section>

      <aside className="inspector">
        <div className="panel-title">
          <Search size={17} />
          <span>Point Inspector</span>
        </div>
        <h3>{selectedNode.text}</h3>
        <p className="type-line">{viewpointLabels[selectedNode.type]} · polarity {selectedNode.polarity.weight.toFixed(1)}</p>

        <div className="score-grid">
          {scoreOrder.map((key) => (
            <button
              key={key}
              className={activeScore === key ? `score-card ${key} active` : `score-card ${key}`}
              type="button"
              onClick={() => setActiveScore(key)}
            >
              <span>{scoreLabels[key]}</span>
              <strong>{Math.round(selectedMeta[key].score * 100)}</strong>
            </button>
          ))}
        </div>

        <section className="meta-panel">
          <div className="panel-title compact">
            <SlidersHorizontal size={15} />
            <span>{scoreLabels[activeScore]} metadata</span>
          </div>
          {selectedMeta[activeScore].details.map((detail) => (
            <div className="meta-row" key={`${detail.name}-${detail.value}`}>
              <span>{detail.name}</span>
              <strong>{detail.value}</strong>
            </div>
          ))}
        </section>

        <section className="sentences">
          <div className="panel-title compact">
            <PenLine size={15} />
            <span>Sentence options</span>
          </div>
          {selectedNode.sentences.map((sentence) => (
            <button
              className={sentence.selected ? 'sentence-option active' : 'sentence-option'}
              key={sentence.id}
              type="button"
              onClick={() => selectSentence(selectedNode.id, sentence.id)}
            >
              {sentence.text}
            </button>
          ))}
        </section>

        <section className="coach-ledger">
          <div className="panel-title compact">
            <Lightbulb size={15} />
            <span>Coach ledger</span>
          </div>
          {coachLedger.slice(0, 3).map((entry) => (
            <div className="coach-entry" key={entry.id}>
              <span>{entry.action}</span>
              <p>{entry.inferred_rule}</p>
            </div>
          ))}
        </section>

        <section className="export-panel">
          <button type="button" onClick={() => downloadText('skeleton.json', exportMinimalJson(skeleton), 'application/json')}>
            <Download size={16} />
            Minimal JSON
          </button>
          <button type="button" onClick={() => downloadText('script.md', exportMarkdown(skeleton), 'text/markdown')}>
            <FileDown size={16} />
            Markdown
          </button>
          <label className="import-button">
            <Upload size={16} />
            Import JSON
            <input type="file" accept="application/json" onChange={(event) => importJson(event.target.files?.[0])} />
          </label>
          <button type="button" onClick={() => window.localStorage.setItem('article-skeleton-forge', JSON.stringify(skeleton))}>
            <Save size={16} />
            Save local
          </button>
        </section>

        <div className="alert-note">
          <AlertTriangle size={15} />
          <span>No LLM calls on navigation. All node clicks, score parsing, and sentence swaps are local.</span>
        </div>
        <div className="schema-note">
          <Braces size={15} />
          <span>PVCA is fixed; sub-metadata stays dynamic through configs and Coach rules.</span>
        </div>
      </aside>
    </main>
  )
}

export default App

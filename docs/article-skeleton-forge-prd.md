## TL;DR
Build Article Skeleton Forge: a text-first AI planning app that turns an input vector plus reusable configs into a selectable point-tree AST, then exports enriched Markdown with metadata. MVP excludes audio, B-roll, auto-publishing, and production backend. This ticket is assigned to `agent/codex` for implementation.

## 1. Why
| ID | Need |
|---|---|
| 1.1 | One-person companies need fast article/script skeleton generation across platforms without manually shaping every outline. |
| 1.2 | Linear AI drafts are hard to inspect, steer, and reuse. The user wants a navigable point tree with selectable options. |
| 1.3 | The system should produce a reusable structure first, then render selected content into Markdown. |
| 1.4 | The product must preserve user taste and feedback through a flexible Coach rule system. |

## 2. Scope
| ID | In scope for MVP |
|---|---|
| 2.1 | Input setup for idea, goal, target time, target polarity, platform config, viewer config, taste profile, template. |
| 2.2 | Deterministic point-tree AST generation with bounded depth/branching. |
| 2.3 | Unified Point node model with children, sentence options, polarity, and PVCA metadata. |
| 2.4 | Dynamic metadata model: fixed PVCA score containers with flexible rule-driven sub-metadata. |
| 2.5 | Coach ledger as adaptive feedback/improvement rule source. |
| 2.6 | Three UI views: Focus Tree, Bird's Eye, Article Sequence. |
| 2.7 | Local node/sentence selection, delete, reorder, score inspection, import/export JSON, export enriched Markdown. |

## 3. Out of Scope
| ID | Out of scope for MVP |
|---|---|
| 3.1 | Audio manifest, TTS, B-roll, video rendering, media decorators. |
| 3.2 | Auto-posting or public platform publishing. |
| 3.3 | Real-time trend ingestion. |
| 3.4 | Multi-user collaboration. |
| 3.5 | Production database/backend auth. |
| 3.6 | Fine-tuning; Coach uses lightweight ledger/in-context rules only. |

## 4. Confirmed Product Model
| ID | Decision |
|---|---|
| 4.1 | The app outputs skeletons first, not full final drafts first. |
| 4.2 | Essential final deliverable is enriched Markdown with metadata. |
| 4.3 | Core state is a single-source-of-truth JSON AST. |
| 4.4 | All nodes are structurally identical Points. |
| 4.5 | Points are categorized by article function/viewpoint type. |
| 4.6 | Each point may have M child points. |
| 4.7 | Each point may have M sentence options; selected sentence stays with its point. |
| 4.8 | Navigation and selection must be local-state operations, not LLM/API calls. |

## 5. Input Contract
| Field | Required | Type | Purpose |
|---|---:|---|---|
| seed_idea | yes | string | Root semantic seed. |
| goal | yes | string | Desired content outcome. |
| target_time_sec | yes | integer | Hard-bounds word budget and tree depth. |
| target_polarity | yes | float -1..1 | Controls positive/negative balance and pruning. |
| taste_profile | yes | object/string | User voice, tone, avoid-list, style references. |
| platform_config | yes | config object | Platform limits, scoring weights, flavor rules. |
| viewer_config | yes | config object | Audience pain, likes/dislikes, vocabulary, resonance rules. |
| template | no | template object | Optional locked topology that LLM/filler populates. |
| coach_ledger | no | array | Prior user edits and inferred improvement rules. |

## 6. Output Contract
| Deliverable | Format | Rule |
|---|---|---|
| Core AST | JSON | Single source of truth for app state. |
| Enriched Script | Markdown | YAML frontmatter + clean rendered script + hidden node metadata where useful. |
| Minimal Export | JSON | Strip unselected branches/sentences to avoid context-window poisoning. |

## 7. Node Schema
```json
{
  "skeleton_id": "skel_hash_001",
  "constraints": {
    "target_time_sec": 60,
    "target_polarity": -0.2,
    "polarity_threshold": 0.8
  },
  "nodes": {
    "pt_001": {
      "id": "pt_001",
      "type": "pain_viewpoint",
      "text": "Hourly billing is a trap.",
      "pvca_meta": "0.85:hook_fit=high retention;length_fit=short|0.92:pain=strong;blame=low|0.88:rule=prefer punchy metaphors|0.90:cohesion=strong;voi=high",
      "polarity": { "is_positive": false, "weight": -0.8 },
      "children_ids": ["pt_002", "pt_003"],
      "sentences": [
        { "id": "s_01", "text": "Hourly billing is a trap.", "selected": true },
        { "id": "s_02", "text": "Trading time for money caps wealth.", "selected": false }
      ],
      "selected": true
    }
  }
}
```

## 8. Dynamic Metadata Model
| ID | Rule |
|---|---|
| 8.1 | PVCA top-level categories are fixed: Platform, Viewer, Coach, Article. |
| 8.2 | PVCA internal sub-metadata is dynamic and generated from reusable configs. |
| 8.3 | Metadata must render generically in UI as `name | score | explanation` or compact equivalent. |
| 8.4 | Platform config controls platform sub-metadata such as hook fit, length fit, trend fit, algorithmic favor. |
| 8.5 | Viewer config controls viewer sub-metadata such as surprise, emotion, dislike/avoidance, pain resonance. |
| 8.6 | Coach config/ledger controls adaptive sub-metadata such as taste match, repeated correction, brand voice, pacing. |
| 8.7 | Article config controls cohesion, VOI, flow, proof strength, structural role. |

## 9. Coach System
| ID | Rule |
|---|---|
| 9.1 | Coach is not a static score; it is a flexible feedback/improvement subsystem. |
| 9.2 | Coach ledger records user edits, deletes, sentence swaps, polarity changes, and inferred rules. |
| 9.3 | Next generation injects top Coach rules as constraints. |
| 9.4 | MVP stores ledger in browser local state/localStorage. |

Example:
```json
{
  "action": "edit",
  "original": "Hourly billing is bad.",
  "new": "Hourly billing is a trap.",
  "inferred_rule": "Prefer punchy metaphors over generic adjectives",
  "count": 3
}
```

## 10. Viewpoint Taxonomy
| Type | Use |
|---|---|
| attention_viewpoint | Hooks, paradoxes, suspense. |
| pain_viewpoint | Loss, anxiety, bottlenecks. |
| identity_viewpoint | Emotional resonance and identity framing. |
| belief_viewpoint | Reframe and paradigm shift. |
| proof_viewpoint | Data, cases, authority, mechanisms. |
| story_viewpoint | Characters, conflict, scenes, arcs. |
| contrast_viewpoint | Before/after, novice/expert, wrong/right. |
| solution_viewpoint | Frameworks, steps, paths. |
| action_viewpoint | Immediate next steps and pitfalls. |
| memory_viewpoint | Analogies, mnemonics, memorable lines. |

## 11. Algorithm
```text
input vector + configs + optional template + coach ledger
-> target_time_sec -> word budget -> target leaves -> max depth
-> generate bounded asymmetric point tree
-> assign polarity + PVCA dynamic metadata
-> prune incompatible branches
-> user edits/selects in local UI
-> export minimal JSON or enriched Markdown
```

| ID | Constraint |
|---|---|
| 11.1 | `word_budget = target_time_sec * 2.5`. |
| 11.2 | `target_leaves = word_budget / avg_words_per_sentence`. |
| 11.3 | Depth is bounded from target leaves and branching factor. |
| 11.4 | Default asymmetric tree: 3 hooks -> 2 points -> 2 sentence variants. |
| 11.5 | MVP may use deterministic local generation before wiring real LLM. |

## 12. UI Behavior
| Action | Behavior | Constraint |
|---|---|---|
| Click node | Center node in Focus Tree; show parent/children nearby. | No server/API fetch. |
| Click score | Parse PVCA meta and show dynamic sub-metadata. | O(1) local parse. |
| Select sentence | Mark clicked sentence selected; unselect sibling options. | Recalculate duration. |
| Delete node | Remove node and descendants from AST. | Warn about removed child nodes/sentences. |
| Drag/reorder in Article View | Mutate sequence/children pointers. | Must run cycle check before commit. |
| Import JSON | Hydrate AST. | Validate schema. |
| Export JSON | Serialize minimal selected AST. | Strip unselected content. |
| Export Markdown | Render selected nodes and selected sentences. | Include YAML frontmatter and metadata. |

## 13. Architecture Defaults
| Layer | MVP choice |
|---|---|
| Frontend | Vite + React + TypeScript. |
| Styling | CSS/Tailwind-compatible token system; no backend dependency. |
| State | Local React state + localStorage. |
| Generation | Deterministic local generator first; real LLM can replace later. |
| Persistence | Import/export JSON and localStorage. |

## 14. Acceptance Criteria
| ID | Criterion |
|---|---|
| 14.1 | User can enter required input vector and choose reusable configs/template. |
| 14.2 | App generates a bounded AST with points, child points, sentence options, polarity, and PVCA metadata. |
| 14.3 | Focus Tree, Bird's Eye, and Article Sequence all read from one AST state. |
| 14.4 | Score click reveals dynamic metadata under the fixed PVCA category. |
| 14.5 | User can select sentence variants and see article output update. |
| 14.6 | User can delete/reorder selected outline items with cycle protection. |
| 14.7 | Exported Markdown includes metadata and clean selected script text. |
| 14.8 | Exported JSON strips unselected content. |
| 14.9 | Coach ledger captures at least edit/delete/sentence-swap feedback events. |

## 15. Changelog
| Date | Modified Agent | Change |
|---|---|---|
| 2026-05-27 | codex | Initial formal PRD from Gemini clarification docs and user corrections. |

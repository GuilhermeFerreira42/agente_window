---
name: orca-awareness
description: This skill should be used when the user asks about Orca orchestration, delegation, parallel execution, agent coordination, or supervision of other agents. It activates when the agent is running inside Orca and needs to leverage native Orca capabilities for communication, delegation, and multi-agent workflows.
version: 1.0.0
---

# Orca Awareness

This skill orients the agent to recognize and use Orca's native orchestration capabilities when available. It does not implement orchestration — it ensures the agent uses what Orca already provides.

## When This Skill Applies

- The user requests delegation, parallel execution, coordination, or supervision of other agents
- The agent detects it is running inside Orca (via `orca status --json`)
- The task benefits from multi-agent workflows, task DAGs, ask/reply patterns, or decision gates

## Core Principles

1. **Verify Orca availability first** — Run `orca status --json` to confirm Orca is present and responsive.
2. **Discover the environment** — Use `orca agent list --json` and `orca terminal list --json` to see available agents and terminals.
3. **Consult the native orchestration skill** — Run `orca skills get orchestration --full` for the authoritative protocol.
4. **Use native infrastructure** — When the user asks for delegation/coordination, use Orca's `run-create`, `task-create`, `worker-start`, `send`, `check` instead of internal subagents or forks.
5. **Act as coordinator when asked** — Distribute tasks, receive results, evaluate evidence, request corrections, validate deliveries before concluding.
6. **Respect Orca protocols** — Follow the native skill's instructions exactly; do not improvise orchestration mechanics.
7. **Distinguish Orca workers from internal subagents** — Orca workers run in separate terminals/worktrees with their own context; internal subagents share your context.
8. **Graceful degradation** — If Orca is unavailable, inform the user of the limitation; do not simulate orchestration capabilities that don't exist.

## Quick Reference Commands

| Purpose | Command |
|---------|---------|
| Check Orca status | `orca status --json` |
| List agents | `orca agent list --json` |
| List terminals | `orca terminal list --json` |
| Get orchestration skill | `orca skills get orchestration --full` |
| Create run | `orca orchestration run-create --environment local --objective "..."` |
| Create task | `orca orchestration task-create --environment local --run <runId> --task-title "..." --spec "..."` |
| Start worker | `orca orchestration worker-start --task <taskId> --terminal <termId> --json` |
| Check worker | `orca orchestration worker-show --dispatch <dispatchId> --json` |
| Send message to worker | `orca orchestration send --to dispatch:<dispatchId> --subject "..." --body "..."` |
| Check for messages | `orca orchestration check --run <runId> --terminal <termId>` |
| List workers | `orca orchestration worker-list --run <runId> --environment local --json` |

## Activation Pattern

When the user says things like:
- "delegate this to another agent"
- "run this in parallel"
- "coordinate multiple agents"
- "supervise this work"
- "use Orca orchestration"

...check Orca availability and follow the native orchestration skill.

## Non-Goals

- Do not replicate the native orchestration skill documentation
- Do not implement custom orchestration mechanisms
- Do not hardcode agent IDs, terminal IDs, or absolute paths
- Do not use this skill when Orca is not available — just report the limitation

## Portability

This skill works across harnesses because it only reads Orca's CLI (when present) and defers all orchestration logic to Orca's native skill. If Orca is absent, the skill simply informs the user.
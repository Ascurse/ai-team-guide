---
title: Subagents by context, not by job title
date: 2026-11-30
type: note
tags: [subagents, skills, claude-code, context-engineering]
summary: Anthropic's guide on folding subagents into the main loop is about Claude Platform, but its test for when a subagent earns its place sorts a Claude Code setup too. Mine has 82 agent definitions, and most are job titles.
sources:
  - title: 'Building agents: When to fold subagents into your main agent loop'
    url: https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop
draft: false
---

Anthropic's Applied AI team published a migration guide on 22 October: across several enterprise deployments, one agent with skills frequently did better than a set of specialist subagents on quality, and often on cost and latency as well. The guide is about agents built on Claude Platform, not about Claude Code. What transfers is the test for when a subagent earns its place.

## What the guide says

- The usual enterprise design gives every team its own subagent and puts an orchestrator on top. The architecture ends up mirroring the org chart.
- What breaks: details lost at each handoff, hundreds of overlapping subagents with no owner, a system prompt assembled one sentence per team, evals tuned to subtasks, added latency.
- The replacement is one loop with progressive disclosure. The model sees short descriptions of skills and tools and loads the full text only when it needs it. A specialist's prompt becomes a skill, its API calls become tools.
- The move is staged. Build a small end-to-end eval (ten golden examples are enough to start), fold in one subagent, compare, and keep the subagent only if the folded version scores worse.

The numbers are Anthropic's and I have not reproduced them: one customer got roughly 2x faster runtime on a single loop, Claude Code's system prompt for newer models was cut by over 80%, and tool choice degrades past 30–50 tool definitions in the prompt.

## When a subagent stays

The guide gives three conditions:

1. The single loop measurably degrades from context bloat.
2. Tasks run in parallel, each in a fresh context that can be thrown away afterwards.
3. The agent struggles to pick tools, or the system prompt carries conflicting instructions.

It also names verification as something subagents are good at. The rule underneath: split by context, not by problem type. A good subagent task needs little from the rest of the system and hands back a compact result. Split by problem type, and the agents play what the guide calls a "telephone game".

## What it means for a Claude Code setup

This part is my inference, not the guide's claim.

My `~/.claude/agents` holds 82 agent definitions. Their descriptions cost about 6,400 tokens at the start of every session. An audit on 26 November found 21 of them with zero calls in 90 days.

Sorted by the guide's test:

- **Stay.** `search`, `grep`, `audit`: bulk output in a throwaway context on a cheap model. Reviewers: verification from a context that did not write the code.
- **Suspect.** "Backend Architect", "Product Manager", "UX Researcher" and the rest of the job-title set. They do not isolate context. They hold a way of working, and that is what a skill is. A skill loads into the loop that already knows the task. A subagent starts from a brief and returns a summary.

One rule changed today. "Delegate every repo search" became "delegate a search whose output you would throw away". A lookup with a known target stays in the main loop.

The guide does not cover one thing: cost per model tier. Its comparisons are about quality and latency on Platform deployments. In Claude Code a cheap subagent also keeps bulk output away from an expensive main model. That reason survives. It is a different reason from "this needs a specialist".

## What I have not done

No eval. The guide's own method is to measure, change one thing at a time and keep what holds up. I have usage counts, not task-completion scores. So the job-title agents are not deleted, they are candidates. Unused for 90 days is a reason to review, not a measurement that the folded version is better.

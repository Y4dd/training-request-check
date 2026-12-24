# Product

<!-- impeccable:product-schema 1 -->

Drawn from the specification (Dec 23, 2026). Lines marked *(assumed)* were inferred, not confirmed by the owner.

## Platform

web

## Stack

React, TypeScript and Vite, as the specification's file layout implies. Static site on GitHub Pages. No server.

## Users

- **Training coordinator (primary).** Takes training requests from managers and decides what the training team commits to. Works on a laptop, often with the manager in the room or on a call *(assumed)*.
- **Consultant.** Uses it to structure a first client meeting.
- **Requesting manager.** Reads the one-page summary and never uses the tool.

## Product Purpose

A manager asks for training. The coordinator records the request, answers a fixed set of questions, and sees which causes are likelier, whether training would help, and what to find out next. Success is a complete check in under ten minutes that the coordinator can defend from the answers behind it.

## Positioning

A fixed, reviewable question set with transparent scoring. Every result traces back to the answers that produced it, so a person can disagree with it. Nothing is generated.

## Operating Context

- One performance problem at a time. The result is a starting point for a conversation, not a diagnosis.
- The summary leaves the tool as one printed page or a PDF.
- Work is saved in one browser. Export and import move it as one JSON file.

## Capabilities and Constraints

- Static site: no accounts, no server, no analytics, no requests to other hosts. Fonts are bundled.
- Questions, weights and suggestions are data. Every screen must work with a different number of questions.
- Terms: request, check, area, flagged, unsure, find-out list, verdict.
- Verdicts are worded as suggestions, always beside the answers that produced them.
- The question set is a draft (version 0.1). No subject-matter expert has reviewed it. Say so in the product.

## Brand Commitments

- The name is "Training-request check". The mark is a plain signpost, never one of the verdict arrows.
- Plain, direct copy. Buttons name what they do.

## Evidence on Hand

Three invented sample requests. There are no users, testimonials or results to cite.

## Product Principles

1. Unsure is a real answer, and it turns into a next step.
2. Show the answers behind every conclusion.
3. Cheaper fixes come first.
4. The manager's own words are kept as they were said.
5. Nothing the person typed is ever lost silently.

## Accessibility & Inclusion

Every control works without a mouse. WCAG 2.2 AA is the working target *(assumed)*.

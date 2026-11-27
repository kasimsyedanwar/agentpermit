# AgentPermit

AI Agent Authorization & Governance Platform

## Overview

AgentPermit is an authorization and governance platform designed
to provide centralized security controls for AI coding agents.

It enables engineering teams to define policies, evaluate agent
actions, require human approval for sensitive operations, and
maintain an auditable history of authorization decisions.

AgentPermit is designed to integrate with OpenAI Codex, Cursor,
and Claude Code while preserving their native security controls.

## Problem Statement

AI coding agents can perform operations such as executing shell
commands, modifying files, installing dependencies, interacting
with Git repositories, and invoking external tools.

As these capabilities expand, engineering teams need consistent
visibility and control over what AI agents are permitted to do.

Managing permissions independently across multiple AI agents
can result in fragmented security policies, inconsistent
authorization decisions, and limited centralized oversight.

AgentPermit aims to address these challenges through a unified
authorization and governance layer.

## Key Capabilities

- Centralized authorization for supported AI-agent actions
- Deterministic policy evaluation
- Organization and project-level access controls
- Role-based access control (RBAC)
- Policy versioning and rollback
- Human approval workflows for sensitive operations
- Agent identity and session management
- Authorization and execution audit trails
- Emergency access suspension
- AI-agent adapters and command-line interface
- Administration dashboard and Policy Playground
- Model Context Protocol (MCP) integration
- Protected AWS resource access
- JavaScript SDK

## Authorization Model

AgentPermit evaluates action requests using three policy effects:

| Decision         | Description                                             |
| ---------------- | ------------------------------------------------------- |
| ALLOW            | The requested action satisfies the applicable policies. |
| REQUIRE_APPROVAL | Human approval is required before execution.            |
| DENY             | The requested action is prohibited.                     |

Policy evaluation is deterministic and does not depend on
an AI model to make security decisions.

## Architecture

AgentPermit follows a modular monolith architecture with
independent packages for policy evaluation, shared contracts,
agent integrations, and developer tooling.

The platform is designed around a centralized REST API,
PostgreSQL persistence, and agent-specific adapters.

## Technology Stack

| Category               | Technology             |
| ---------------------- | ---------------------- |
| Languages              | TypeScript, JavaScript |
| Runtime                | Node.js                |
| Backend                | Express.js             |
| Database               | PostgreSQL             |
| ORM                    | Prisma                 |
| Validation             | Zod                    |
| Logging                | Pino                   |
| Frontend               | React                  |
| Testing                | Vitest, Supertest, k6  |
| Containerization       | Docker                 |
| Cloud Architecture     | AWS                    |
| Infrastructure as Code | AWS CDK                |
| CI/CD                  | GitHub Actions         |
| Package Manager        | pnpm                   |

## AI-Agent Integrations

AgentPermit targets the following AI coding agents:

- OpenAI Codex
- Cursor
- Claude Code

Integration coverage depends on the capabilities and
enforcement behavior of each supported agent.

AgentPermit complements native agent security mechanisms
rather than replacing them or guaranteeing universal
enforcement.

## Getting Started

### Prerequisites

- Node.js 24
- pnpm 12
- Git

### Installation

Install workspace dependencies from the repository root:

```bash
pnpm install
```

Full local startup, database configuration, environment
variables, and testing instructions will be provided once
the application is ready for execution.

## Cloud Infrastructure

AgentPermit includes a planned AWS reference architecture
implemented using AWS CDK.

The initial release focuses on reproducible local execution,
controlled AWS integration testing, and infrastructure
validation without requiring live AWS provisioning.

## Project Status

Currently under development.

Target release: V1.0.0

The capabilities described above represent the intended
product scope. Implementation and integration verification
are ongoing.

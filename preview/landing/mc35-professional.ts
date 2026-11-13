import {
  EXCLUDED_CAPABILITIES,
  isKnownBundle,
  resolveConfiguration,
} from '../../src/app/marea-catalog/data/configurator-engine';
import type {
  ConfiguratorAnswers,
  ConfiguratorResult,
} from '../../src/app/marea-catalog/data/configurator-engine';
import { triageFor } from '../../src/app/marea-catalog/data/configurator-triage';
import { evaluateFamilyReadiness } from '../../src/app/marea-catalog/governance/sku-readiness';
import { governLine } from './mc35-governance';
import type { GovernedLine } from './mc35-governance';

type Role = 'admin' | 'operator' | 'viewer';
type Authorize = (
  token: string,
  orgId: string,
  scope: { roles?: Role[]; vesselId?: string },
) => { user: string; role: Role; professionalRole?: string | null } | null;
type Stage = 'INTAKE' | 'ASSESSMENT_REQUESTED' | 'DRAFT' | 'REVIEW' | 'CONDITIONAL_APPROVAL';
type Lead = {
  id: string;
  orgId: string;
  owner: string;
  assignee: string | null;
  vesselId: string;
  requirements: string;
  families: string[];
  readiness: { family: string; orderability: string; missing: readonly string[] }[];
  stage: Stage;
  configuration: ConfiguratorResult | null;
  lines: GovernedLine[];
  lineGovernance: NonNullable<ReturnType<typeof governLine>>[];
  history: string[];
};

const families = ['NAV', 'AIS', 'WEATHER', 'HUB', 'SENSE', 'DISPLAY', 'WATCH', 'PILOT', 'FLEET'];
const transitions: Partial<Record<Stage, Stage[]>> = {
  INTAKE: ['ASSESSMENT_REQUESTED'],
  ASSESSMENT_REQUESTED: ['DRAFT'],
  DRAFT: ['REVIEW'],
  REVIEW: ['DRAFT', 'CONDITIONAL_APPROVAL'],
  CONDITIONAL_APPROVAL: ['DRAFT'],
};
const text = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= 500;

/** Server-owned, synthetic-only workspace. All access is re-authorized through the fleet boundary. */
export class Mc35Professional {
  private readonly leads = new Map<string, Lead>();
  private readonly operations = new Set<string>();
  private readonly authorize: Authorize;
  private readonly eligible: (orgId: string, user: string, vesselId: string) => boolean;
  private nextId = 1;

  constructor(
    authorize: Authorize,
    eligible: (orgId: string, user: string, vesselId: string) => boolean = () => false,
  ) {
    this.authorize = authorize;
    this.eligible = eligible;
  }

  private permitted(token: string, orgId: string, lead: Lead, write: boolean, allowOwner = false) {
    const actor = this.authorize(token, orgId, {
      vesselId: lead.vesselId,
      ...(write && !allowOwner ? { roles: ['admin', 'operator'] as Role[] } : {}),
    });
    return actor &&
      (!write || actor.role !== 'viewer' || (allowOwner && actor.professionalRole === 'owner')) &&
      lead.orgId === orgId &&
      (actor.role === 'admin' || actor.user === lead.owner || actor.user === lead.assignee)
      ? actor
      : null;
  }

  private change(
    token: string,
    orgId: string,
    id: string,
    operation: string,
    action: (lead: Lead) => boolean,
    adminOnly = false,
    allowOwner = false,
  ): string {
    const lead = this.leads.get(id);
    if (!lead) return 'UNAUTHORIZED';
    const actor = this.permitted(token, orgId, lead, true, allowOwner);
    if (!actor || (adminOnly && actor.role !== 'admin')) return 'UNAUTHORIZED';
    if (!text(operation)) return 'INVALID';
    const key = `${orgId}\u0000${operation}`;
    if (this.operations.has(key)) return 'REPLAY';
    if (!action(lead)) return 'INVALID';
    this.operations.add(key);
    lead.history.splice(
      lead.history.length - 1,
      0,
      `Audit: ${actor.user} (${actor.role}); operation ${operation}`,
    );
    return 'OK';
  }

  create(
    token: string,
    orgId: string,
    vesselId: string,
    requirements: string,
    selected: string[],
    operation: string,
  ): { status: string; id?: string } {
    if (!text(vesselId)) return { status: 'UNAUTHORIZED' };
    const actor = this.authorize(token, orgId, { vesselId });
    if (!actor || (actor.role === 'viewer' && actor.professionalRole !== 'owner'))
      return { status: 'UNAUTHORIZED' };
    if (
      !text(operation) ||
      !text(requirements) ||
      !Array.isArray(selected) ||
      !selected.length ||
      selected.some((f) => !families.includes(f)) ||
      new Set(selected).size !== selected.length
    )
      return { status: 'INVALID' };
    const key = `${orgId}\u0000${operation}`;
    if (this.operations.has(key)) return { status: 'REPLAY' };
    const id = `LEAD-${this.nextId++}`;
    this.leads.set(id, {
      id,
      orgId,
      owner: actor.user,
      assignee: null,
      vesselId,
      requirements,
      families: [...selected],
      readiness: selected.map((family) => {
        const decision = evaluateFamilyReadiness(family);
        return {
          family,
          orderability: decision.commercialOrderability,
          missing: decision.missingPrerequisites,
        };
      }),
      stage: 'INTAKE',
      configuration: null,
      lines: [],
      lineGovernance: [],
      history: [
        'Synthetic lead created',
        `Audit: ${actor.user} (${actor.role}); operation ${operation}`,
      ],
    });
    this.operations.add(key);
    return { status: 'OK', id };
  }

  read(token: string, orgId: string, id: string): Lead | null {
    const lead = this.leads.get(id);
    return lead && this.permitted(token, orgId, lead, false) ? structuredClone(lead) : null;
  }

  list(token: string, orgId: string): Lead[] {
    return [...this.leads.values()]
      .filter((lead) => this.permitted(token, orgId, lead, false))
      .map((lead) => structuredClone(lead));
  }

  assign(token: string, orgId: string, id: string, operation: string, user: string): string {
    return this.change(
      token,
      orgId,
      id,
      operation,
      (lead) => {
        if (!this.eligible(orgId, user, lead.vesselId)) return false;
        lead.assignee = user;
        lead.history.push(`Synthetic professional assigned: ${user}`);
        return true;
      },
      true,
    );
  }

  assess(
    token: string,
    orgId: string,
    id: string,
    operation: string,
    bundleId: string,
    answers: ConfiguratorAnswers,
    requestedCapabilities: string[],
  ): string {
    return this.change(
      token,
      orgId,
      id,
      operation,
      (lead) => {
        if (
          lead.stage !== 'INTAKE' ||
          !answers ||
          typeof answers !== 'object' ||
          Array.isArray(answers) ||
          Object.values(answers).some((value) => value !== undefined && !text(value)) ||
          !isKnownBundle(bundleId) ||
          !Array.isArray(requestedCapabilities) ||
          requestedCapabilities.some(
            (c) => !(EXCLUDED_CAPABILITIES as readonly string[]).includes(c),
          )
        )
          return false;
        const result = resolveConfiguration({ bundleId, answers, requestedCapabilities });
        lead.configuration = result;
        lead.history.push(
          `Compatibility: ${result.outcome}; ${triageFor(result).route}; unresolved ${result.unresolvedQuestionIds.join(', ') || 'none'}; rules ${result.ruleIds.join(', ') || 'none'}`,
        );
        return true;
      },
      false,
      true,
    );
  }

  advance(token: string, orgId: string, id: string, operation: string, stage: Stage): string {
    return this.change(
      token,
      orgId,
      id,
      operation,
      (lead) => {
        if (
          !transitions[lead.stage]?.includes(stage) ||
          !lead.configuration ||
          lead.configuration.outcome === 'NOT_SUPPORTED'
        )
          return false;
        if (stage === 'CONDITIONAL_APPROVAL' && !lead.lines.length) return false;
        lead.stage = stage;
        lead.history.push(`Workflow: ${stage}`);
        return true;
      },
      stage === 'CONDITIONAL_APPROVAL',
      stage === 'ASSESSMENT_REQUESTED',
    );
  }

  revise(
    token: string,
    orgId: string,
    id: string,
    operation: string,
    lines: GovernedLine[],
  ): string {
    return this.change(token, orgId, id, operation, (lead) => {
      if (
        lead.stage !== 'DRAFT' ||
        !Array.isArray(lines) ||
        !lines.length ||
        lines.some(
          (line) =>
            !line ||
            !['family,syntheticUnits', 'candidateId,family,syntheticUnits'].includes(
              Object.keys(line).sort().join(','),
            ) ||
            !lead.families.includes(line.family) ||
            !Number.isSafeInteger(line.syntheticUnits) ||
            line.syntheticUnits < 0 ||
            line.syntheticUnits > 100000,
        )
      )
        return false;
      if (new Set(lines.map((line) => line.family)).size !== lines.length) return false;
      if (!lead.configuration) return false;
      const decisions = lines.map((line) => governLine(line, lead.configuration!));
      if (decisions.some((decision) => !decision)) return false;
      lead.lines = structuredClone(lines);
      lead.lineGovernance = decisions as NonNullable<ReturnType<typeof governLine>>[];
      lead.history.push(
        `Synthetic draft revised; no approved price or order: ${JSON.stringify(lines)}`,
      );
      return true;
    });
  }

  activity(token: string, orgId: string, id: string, operation: string, note: string): string {
    return this.change(token, orgId, id, operation, (lead) => {
      if (!text(note)) return false;
      lead.history.push(`Follow-up: ${note.trim()}`);
      return true;
    });
  }
}

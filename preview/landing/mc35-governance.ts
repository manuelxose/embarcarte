import { BUNDLES } from '../../src/app/marea-catalog/data/bundle-comparison';
import type { ConfiguratorResult } from '../../src/app/marea-catalog/data/configurator-engine';
import {
  resolveCandidateIdentity,
  resolveFamilyIdentity,
} from '../../src/app/marea-catalog/governance/sku-identity';
import {
  evaluateCandidateReadiness,
  evaluateFamilyReadiness,
} from '../../src/app/marea-catalog/governance/sku-readiness';

export type GovernedLine = { family: string; syntheticUnits: number; candidateId?: string };

/** MC-25 identity and readiness are authoritative; a candidate is never a merchant SKU. */
export function governLine(line: GovernedLine, configuration: ConfiguratorResult) {
  const identity =
    line.candidateId === undefined
      ? resolveFamilyIdentity(line.family)
      : resolveCandidateIdentity(line.candidateId);
  if (identity.kind === 'UNKNOWN_IDENTITY' || identity.familyId !== line.family) return null;
  if (line.candidateId !== undefined) {
    const bundle = BUNDLES.find((item) => item.bundleId === configuration.bundleId);
    if (!bundle?.lines.some((item) => item.editionId === identity.edition?.editionId)) return null;
  }
  const readiness =
    line.candidateId === undefined
      ? evaluateFamilyReadiness(line.family)
      : evaluateCandidateReadiness(line.candidateId);
  return {
    identityKind: identity.kind,
    orderability: readiness.commercialOrderability,
    missing: readiness.missingPrerequisites,
    compatibility: configuration.outcome,
    unresolved: configuration.unresolvedQuestionIds,
    quoteState: 'CONDITIONAL' as const,
  };
}

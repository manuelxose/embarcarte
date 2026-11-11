// Local fixtures exercise ingestion independently; cross-repository tests inject the shared package.
import { negotiateObservation } from './mc32-negotiated-observation.mjs';
import { validateStoredObservation } from './mc32-observation.mjs';

export const fixtureObservationContract = Object.freeze({
  negotiateMc32Observation: negotiateObservation,
  validateMc32Observation: validateStoredObservation,
});

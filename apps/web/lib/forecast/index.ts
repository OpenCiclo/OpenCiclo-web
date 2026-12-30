// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

export { predict, releasedConfig, releasedPrior } from "./predict";
export {
  discreteLaplacePmf,
  lengthDistribution,
  mostLikelyLength,
} from "./distribution";
export { estimateScale, mixedScale, shrinkTowardPrior } from "./shrinkage";
export type { Forecast, PopulationPrior } from "./types";

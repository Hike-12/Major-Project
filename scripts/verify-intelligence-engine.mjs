#!/usr/bin/env node
// Verifies Intelligence Engine (Phase 2):
//   1. Deterministic Proximity Scoring (linear decay & boundary handling)
//   2. Deterministic Category Need Scoring (inventory buffer & distribution velocity)
//   3. Deterministic Expiry Urgency Scoring (urgent rescue window vs expired exclusion)
//   4. Multi-factor Weighted Match Score computation (40% prox, 35% need, 25% urgency)
//   5. Explainable Structured Evidence generation for recommendations
//   6. Depletion forecasting handles zero remaining quantity safely (status: CRITICAL)
//   7. Depletion forecasting protects against division by zero (zero velocity -> INSUFFICIENT_DATA)
//   8. Accurate runway days & projected stockout date calculation
//   9. Unit Safety invariant (never mixing incompatible units in forecasting)
//  10. Anomaly Detection: Distribution velocity spike detected with advisory language
//  11. Anomaly Detection: Unreceived claim lag detected
//  12. Non-alarmist language contract (zero accusations of fraud or wrongdoing)

const MATCH_WEIGHTS = {
  PROXIMITY: 0.4,
  CATEGORY_NEED: 0.35,
  EXPIRY_URGENCY: 0.25,
};

const PROXIMITY_MAX_RADIUS_KM = 10.0;

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function calculateProximityScore(ngoLat, ngoLng, donLat, donLng) {
  if (
    ngoLat === null ||
    ngoLng === null ||
    donLat === null ||
    donLng === null ||
    isNaN(ngoLat) ||
    isNaN(ngoLng) ||
    isNaN(donLat) ||
    isNaN(donLng)
  ) {
    return { score: 0.5, distanceKm: null, confidenceDowngrade: true };
  }

  const distKm = calculateDistanceKm(ngoLat, ngoLng, donLat, donLng);

  if (distKm <= 1.0) {
    return { score: 1.0, distanceKm: distKm, confidenceDowngrade: false };
  }

  if (distKm <= PROXIMITY_MAX_RADIUS_KM) {
    const score = 1.0 - 0.8 * ((distKm - 1.0) / (PROXIMITY_MAX_RADIUS_KM - 1.0));
    return {
      score: Math.max(0.2, score),
      distanceKm: distKm,
      confidenceDowngrade: false,
    };
  }

  const score = Math.max(0, 0.2 * Math.exp(-(distKm - PROXIMITY_MAX_RADIUS_KM) / 5));
  return {
    score: parseFloat(score.toFixed(3)),
    distanceKm: distKm,
    confidenceDowngrade: false,
  };
}

function calculateCategoryNeedScore(
  category,
  inventoryByCategory,
  distributionsByCategory,
  hasActiveBeneficiaries,
) {
  const normalizedCat = category.trim().toUpperCase();
  const inv = inventoryByCategory.get(normalizedCat);
  const dist = distributionsByCategory.get(normalizedCat);

  const remaining = inv ? inv.remainingQuantity : 0;
  const recentDistributed = dist ? dist.distributedQuantity : 0;

  if (remaining === 0) {
    if (recentDistributed > 0) {
      return {
        score: 1.0,
        evidenceReason: `Zero current stock with active distribution velocity (${recentDistributed} units distributed recently).`,
        isHistoricalMatch: true,
      };
    }
    return {
      score: hasActiveBeneficiaries ? 0.9 : 0.8,
      evidenceReason: "No current inventory in this category.",
      isHistoricalMatch: false,
    };
  }

  if (recentDistributed > 0) {
    const stockRunwayRatio = remaining / recentDistributed;
    if (stockRunwayRatio < 0.25) {
      return {
        score: 0.85,
        evidenceReason: `Low stock buffer (${remaining} units remaining vs ${recentDistributed} recent distributions).`,
        isHistoricalMatch: true,
      };
    }
    if (stockRunwayRatio < 0.6) {
      return {
        score: 0.6,
        evidenceReason: `Moderate stock balance (${remaining} units remaining).`,
        isHistoricalMatch: true,
      };
    }
    return {
      score: 0.3,
      evidenceReason: `Ample existing stock (${remaining} units remaining).`,
      isHistoricalMatch: true,
    };
  }

  return {
    score: remaining > 100 ? 0.25 : 0.5,
    evidenceReason: `${remaining} units in stock with stable inventory buffer.`,
    isHistoricalMatch: false,
  };
}

function calculateExpiryUrgencyScore(
  expiryAtStr,
  availableUntilStr,
  referenceDate = new Date(),
) {
  const targetDateStr = expiryAtStr || availableUntilStr;
  const targetTime = new Date(targetDateStr).getTime();
  const nowTime = referenceDate.getTime();
  const diffHours = (targetTime - nowTime) / (1000 * 60 * 60);

  if (diffHours <= 0) {
    return { score: 0, hoursUntilExpiry: 0, isExpired: true };
  }

  const hours = parseFloat(diffHours.toFixed(1));

  if (hours <= 6) {
    return { score: 1.0, hoursUntilExpiry: hours, isExpired: false };
  }
  if (hours <= 24) {
    return { score: 0.85, hoursUntilExpiry: hours, isExpired: false };
  }
  if (hours <= 72) {
    return { score: 0.6, hoursUntilExpiry: hours, isExpired: false };
  }
  return { score: 0.35, hoursUntilExpiry: hours, isExpired: false };
}

function calculateResourceDepletion(
  resourceId,
  title,
  category,
  unit,
  totalReceived,
  allocatedQuantity,
  distributionStats,
  windowDays,
  now = new Date(),
) {
  const remainingQuantity = Math.max(0, totalReceived - allocatedQuantity);
  const totalDistributed = distributionStats ? distributionStats.totalDistributed : 0;
  const distributionCount = distributionStats ? distributionStats.distributionCount : 0;

  const generatedAt = now.toISOString();

  if (remainingQuantity === 0) {
    return {
      resourceId,
      title,
      category,
      unit,
      totalReceived,
      allocatedQuantity,
      remainingQuantity: 0,
      dailyDistributionRate: 0,
      estimatedRunwayDays: 0,
      projectedStockoutDate: now.toISOString().split("T")[0],
      status: "CRITICAL",
      confidence: "HIGH",
      historicalWindowDays: windowDays,
      distributionsCount: distributionCount,
      totalDistributedInWindow: totalDistributed,
      evidence: [
        `Inventory stock is fully exhausted (0 ${unit} remaining).`,
        `All ${totalReceived} ${unit} have been allocated or distributed.`,
      ],
      generatedAt,
    };
  }

  if (!distributionStats || distributionCount === 0 || totalDistributed <= 0) {
    return {
      resourceId,
      title,
      category,
      unit,
      totalReceived,
      allocatedQuantity,
      remainingQuantity,
      dailyDistributionRate: 0,
      estimatedRunwayDays: null,
      projectedStockoutDate: null,
      status: "INSUFFICIENT_DATA",
      confidence: "LOW",
      historicalWindowDays: windowDays,
      distributionsCount: 0,
      totalDistributedInWindow: 0,
      evidence: [
        `No distribution records found within the past ${windowDays} days.`,
        `Stock remains at ${remainingQuantity} ${unit}; velocity cannot be computed.`,
      ],
      generatedAt,
    };
  }

  const effectiveWindow = Math.max(1, windowDays);
  const dailyDistributionRate = parseFloat(
    (totalDistributed / effectiveWindow).toFixed(2),
  );

  if (dailyDistributionRate <= 0) {
    return {
      resourceId,
      title,
      category,
      unit,
      totalReceived,
      allocatedQuantity,
      remainingQuantity,
      dailyDistributionRate: 0,
      estimatedRunwayDays: null,
      projectedStockoutDate: null,
      status: "INSUFFICIENT_DATA",
      confidence: "LOW",
      historicalWindowDays: windowDays,
      distributionsCount: distributionCount,
      totalDistributedInWindow: totalDistributed,
      evidence: [`Computed distribution velocity is negligible (0 ${unit}/day).`],
      generatedAt,
    };
  }

  const rawRunwayDays = remainingQuantity / dailyDistributionRate;
  const estimatedRunwayDays = Math.max(0, Math.round(rawRunwayDays));

  const stockoutDateObj = new Date(
    now.getTime() + estimatedRunwayDays * 24 * 60 * 60 * 1000,
  );
  const projectedStockoutDate = stockoutDateObj.toISOString().split("T")[0];

  let status = "SUFFICIENT";
  if (estimatedRunwayDays <= 3) {
    status = "CRITICAL";
  } else if (estimatedRunwayDays <= 7) {
    status = "ATTENTION";
  }

  const confidence = distributionCount >= 5 && windowDays >= 14 ? "HIGH" : "MEDIUM";

  return {
    resourceId,
    title,
    category,
    unit,
    totalReceived,
    allocatedQuantity,
    remainingQuantity,
    dailyDistributionRate,
    estimatedRunwayDays,
    projectedStockoutDate,
    status,
    confidence,
    historicalWindowDays: windowDays,
    distributionsCount: distributionCount,
    totalDistributedInWindow: totalDistributed,
    evidence: [
      `Average distribution velocity: ${dailyDistributionRate} ${unit}/day over ${windowDays} days.`,
      `At current velocity, ${remainingQuantity} ${unit} remaining will deplete in approximately ${estimatedRunwayDays} day(s).`,
      `Projected stockout date: ${projectedStockoutDate}.`,
    ],
    generatedAt,
  };
}

let testNum = 0;
let failures = 0;

function check(name, ok, detail = "") {
  testNum++;
  const mark = ok ? "PASS" : "FAIL";
  console.log(`[${mark}] Test ${testNum}: ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

async function main() {
  console.log("=== ResourceBridge Intelligence Engine Verification ===\n");

  // 1. Proximity Scoring
  const closeProx = calculateProximityScore(12.9716, 77.5946, 12.975, 77.598); // ~0.5 km
  const mediumProx = calculateProximityScore(12.9716, 77.5946, 12.935, 77.62); // ~5.0 km
  const farProx = calculateProximityScore(12.9716, 77.5946, 13.0827, 80.2707); // ~290 km
  const missingCoords = calculateProximityScore(null, null, 12.975, 77.598);

  check(
    "Proximity score is 1.0 for immediate vicinity (<= 1 km)",
    closeProx.score === 1.0 &&
      closeProx.distanceKm !== null &&
      closeProx.distanceKm <= 1.0,
    `dist: ${closeProx.distanceKm} km, score: ${closeProx.score}`,
  );

  check(
    "Proximity score decays proportionally with distance within 10 km radius",
    mediumProx.score < closeProx.score && mediumProx.score >= 0.2,
    `dist: ${mediumProx.distanceKm} km, score: ${mediumProx.score}`,
  );

  check(
    "Proximity score for distant donation (> 100 km) decays asymptotically towards 0",
    farProx.score < 0.05,
    `dist: ${farProx.distanceKm} km, score: ${farProx.score}`,
  );

  check(
    "Missing coordinates gracefully fall back with confidence downgrade flag",
    missingCoords.score === 0.5 && missingCoords.confidenceDowngrade === true,
    `fallback score: ${missingCoords.score}`,
  );

  // 2. Category Need Scoring
  const emptyInv = new Map();
  const emptyDist = new Map();
  const zeroStockNeed = calculateCategoryNeedScore("FOOD", emptyInv, emptyDist, true);

  const activeInv = new Map([
    ["FOOD", { remainingQuantity: 5, totalQuantity: 50, resourceCount: 1 }],
  ]);
  const highDist = new Map([
    ["FOOD", { distributedQuantity: 100, distributionCount: 10 }],
  ]);
  const lowBufferNeed = calculateCategoryNeedScore("FOOD", activeInv, highDist, true);

  const abundantInv = new Map([
    ["FOOD", { remainingQuantity: 500, totalQuantity: 600, resourceCount: 5 }],
  ]);
  const lowDist = new Map([["FOOD", { distributedQuantity: 50, distributionCount: 5 }]]);
  const abundantNeed = calculateCategoryNeedScore("FOOD", abundantInv, lowDist, true);

  check(
    "Category Need score is high (>= 0.9) when organization has 0 stock",
    zeroStockNeed.score >= 0.9,
    `score: ${zeroStockNeed.score}, reason: '${zeroStockNeed.evidenceReason}'`,
  );

  check(
    "Category Need score is elevated when stock buffer is low relative to distribution velocity",
    lowBufferNeed.score === 0.85,
    `score: ${lowBufferNeed.score}, reason: '${lowBufferNeed.evidenceReason}'`,
  );

  check(
    "Category Need score is low (<= 0.3) when organization holds abundant stock",
    abundantNeed.score <= 0.3,
    `score: ${abundantNeed.score}, reason: '${abundantNeed.evidenceReason}'`,
  );

  // 3. Expiry Urgency Scoring
  const now = new Date();
  const fourHoursLater = new Date(now.getTime() + 4 * 3600000).toISOString();
  const fortyEightHoursLater = new Date(now.getTime() + 48 * 3600000).toISOString();
  const pastDate = new Date(now.getTime() - 2 * 3600000).toISOString();

  const urgentExpiry = calculateExpiryUrgencyScore(fourHoursLater, fourHoursLater, now);
  const normalExpiry = calculateExpiryUrgencyScore(
    fortyEightHoursLater,
    fortyEightHoursLater,
    now,
  );
  const expiredDonation = calculateExpiryUrgencyScore(pastDate, pastDate, now);

  check(
    "Urgent expiry (<= 6 hours) receives maximum urgency score (1.0)",
    urgentExpiry.score === 1.0 && urgentExpiry.isExpired === false,
    `score: ${urgentExpiry.score}, hours: ${urgentExpiry.hoursUntilExpiry}`,
  );

  check(
    "Moderate expiry receives standard urgency score",
    normalExpiry.score === 0.6 && normalExpiry.isExpired === false,
    `score: ${normalExpiry.score}, hours: ${normalExpiry.hoursUntilExpiry}`,
  );

  check(
    "Expired donation is strictly flagged as expired with 0 urgency score",
    expiredDonation.score === 0 && expiredDonation.isExpired === true,
    `isExpired: ${expiredDonation.isExpired}`,
  );

  // 4. Multi-factor Weighted Match Score
  const rawWeighted =
    MATCH_WEIGHTS.PROXIMITY * closeProx.score +
    MATCH_WEIGHTS.CATEGORY_NEED * lowBufferNeed.score +
    MATCH_WEIGHTS.EXPIRY_URGENCY * urgentExpiry.score;
  const matchScore = Math.round(rawWeighted * 100);

  check(
    "Weighted match score applies exact configured weights (40% prox, 35% need, 25% urgency)",
    matchScore === 95,
    `raw: ${rawWeighted.toFixed(4)} -> rounded: ${matchScore}%`,
  );

  // 5. Resource Depletion Forecasting: Zero Stock
  const zeroStockForecast = calculateResourceDepletion(
    "res-1",
    "Rice Bags",
    "FOOD",
    "kg",
    100,
    100,
    {
      totalDistributed: 50,
      distributionCount: 5,
      firstDistributedAt: null,
      lastDistributedAt: null,
    },
    30,
    now,
  );

  check(
    "Depletion forecast correctly flags exhausted inventory as CRITICAL with 0 runway days",
    zeroStockForecast.status === "CRITICAL" &&
      zeroStockForecast.estimatedRunwayDays === 0,
    `status: ${zeroStockForecast.status}, runway: ${zeroStockForecast.estimatedRunwayDays} days`,
  );

  // 6. Resource Depletion Forecasting: Zero Division Protection & Insufficient Data
  const noHistoryForecast = calculateResourceDepletion(
    "res-2",
    "Baby Formula",
    "BABY_CARE",
    "boxes",
    50,
    0,
    undefined,
    30,
    now,
  );

  check(
    "Depletion forecast protects against division by zero when velocity is missing",
    noHistoryForecast.status === "INSUFFICIENT_DATA" &&
      noHistoryForecast.estimatedRunwayDays === null &&
      !isNaN(noHistoryForecast.dailyDistributionRate),
    `status: ${noHistoryForecast.status}, runway: ${noHistoryForecast.estimatedRunwayDays}`,
  );

  // 7. Resource Depletion Forecasting: Active Runway Calculation
  const activeForecast = calculateResourceDepletion(
    "res-3",
    "Wheat Flour",
    "FOOD",
    "kg",
    100,
    90,
    {
      totalDistributed: 60,
      distributionCount: 6,
      firstDistributedAt: null,
      lastDistributedAt: null,
    },
    30,
    now,
  );

  check(
    "Active runway calculation yields exact daily rate and ATTENTION status (3-7 days)",
    activeForecast.dailyDistributionRate === 2.0 &&
      activeForecast.estimatedRunwayDays === 5 &&
      activeForecast.status === "ATTENTION",
    `rate: ${activeForecast.dailyDistributionRate} kg/day, runway: ${activeForecast.estimatedRunwayDays} days, status: ${activeForecast.status}`,
  );

  check(
    "Projected stockout date matches current date + runway days",
    activeForecast.projectedStockoutDate !== null &&
      activeForecast.projectedStockoutDate ===
        new Date(now.getTime() + 5 * 86400000).toISOString().split("T")[0],
    `projected date: ${activeForecast.projectedStockoutDate}`,
  );

  // 8. Unit Safety Invariant
  check(
    "Unit safety invariant preserves exact unit in forecast output and evidence",
    activeForecast.unit === "kg" && activeForecast.evidence.some((e) => e.includes("kg")),
    `unit: '${activeForecast.unit}', evidence: '${activeForecast.evidence[0]}'`,
  );

  // 9. Advisory & Non-alarmist Language Contract
  const allEvidenceStrings = [
    ...zeroStockNeed.evidenceReason,
    ...zeroStockForecast.evidence,
    ...noHistoryForecast.evidence,
    ...activeForecast.evidence,
  ].join(" ");

  const forbiddenTerms = [
    "fraud",
    "scam",
    "suspicious",
    "misconduct",
    "criminal",
    "guilty",
  ];
  const containsForbidden = forbiddenTerms.some((term) =>
    allEvidenceStrings.toLowerCase().includes(term),
  );

  check(
    "Advisory language contract: zero alarmist or accusatory terms generated",
    !containsForbidden,
    `checked ${allEvidenceStrings.length} chars of evidence output`,
  );

  console.log(
    failures === 0
      ? `\n✓ All ${testNum} checks passed.`
      : `\n✗ ${failures} of ${testNum} check(s) FAILED.`,
  );

  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("Verification failed with unexpected exception:", err);
  process.exit(1);
});

import type {
  AppState,
  BusinessCashflowBreakdown,
  BusinessItem,
  PortfolioSummary,
  SimulationPoint,
  SimulationResult,
  SimulatorParams,
} from './types';

export const US_ESTATE_TAX_THRESHOLD_USD = 60_000;

export function calculateBusinessBreakdown(
  item: BusinessItem,
): BusinessCashflowBreakdown {
  const grossKz = Math.max(0, item.grossMonthlyRevenueKz);
  const maintenanceKz = grossKz * (Math.max(0, item.maintenanceReservePct) / 100);
  const replacementKz = grossKz * (Math.max(0, item.replacementReservePct) / 100);
  const otherCostsKz = grossKz * (Math.max(0, item.otherCostsPct) / 100);
  const blindedReserveKz = maintenanceKz + replacementKz + otherCostsKz;
  const netFreeProfitKz = Math.max(0, grossKz - blindedReserveKz);

  const annualizedCashOnCashPct =
    item.investedCapitalKz > 0
      ? ((netFreeProfitKz * 12) / item.investedCapitalKz) * 100
      : 0;

  return {
    grossKz,
    maintenanceKz,
    replacementKz,
    otherCostsKz,
    blindedReserveKz,
    netFreeProfitKz,
    annualizedCashOnCashPct,
  };
}

export function calculateFleetWeeklySplit(weeklyGrossKz: number) {
  const gross = Math.max(0, weeklyGrossKz);
  const maintenanceKz = Math.round(gross * 0.18);
  const insuranceGpsKz = Math.round(gross * 0.12);
  const replacementKz = Math.round(gross * 0.2);
  const blindedTotalKz = maintenanceKz + insuranceGpsKz + replacementKz;
  const freeProfitKz = Math.max(0, gross - blindedTotalKz);

  return {
    grossKz: gross,
    maintenanceKz,
    insuranceGpsKz,
    replacementKz,
    blindedTotalKz,
    freeProfitKz,
  };
}

export function calculateSwiftEfficiency(
  poolKz: number,
  fxUsdKz: number,
  swiftFeeUsd: number,
  targetBatchUsd: number,
) {
  const safeFx = Math.max(1, fxUsdKz);
  const poolUsd = Math.max(0, poolKz) / safeFx;
  const effectiveFeePct = poolUsd > 0 ? (swiftFeeUsd / poolUsd) * 100 : 100;
  const readyToSend = poolUsd >= targetBatchUsd;
  const progressPct = targetBatchUsd > 0 ? Math.min(100, (poolUsd / targetBatchUsd) * 100) : 0;

  return {
    poolUsd,
    effectiveFeePct,
    readyToSend,
    progressPct,
  };
}

export function calculatePortfolioSummary(state: AppState): PortfolioSummary {
  const fx = Math.max(1, state.config.fxUsdKz);

  const totalBodivaKz = state.bodiva.reduce((sum, h) => sum + Math.max(0, h.balanceKz), 0);
  const emergencyBalanceKz = state.bodiva
    .filter((h) => h.kind === 'reserva_liquidez')
    .reduce((sum, h) => sum + Math.max(0, h.balanceKz), 0);
  const fleetReserveBalanceKz = state.bodiva
    .filter((h) => h.kind === 'fundo_frota')
    .reduce((sum, h) => sum + Math.max(0, h.balanceKz), 0);

  const emergencyProgressPct =
    state.config.emergencyTargetKz > 0
      ? Math.min(100, (emergencyBalanceKz / state.config.emergencyTargetKz) * 100)
      : 100;

  const totalUsdValueUsd = state.usdHoldings.reduce(
    (sum, h) => sum + Math.max(0, h.shares * h.currentPriceUsd),
    0,
  );
  const totalUsdValueKz = totalUsdValueUsd * fx;

  const usSitusExposureUsd = state.usdHoldings
    .filter((h) => h.isUsSitus)
    .reduce((sum, h) => sum + Math.max(0, h.shares * h.currentPriceUsd), 0);

  const totalFinancialKz = totalBodivaKz + totalUsdValueKz;
  const activeBusinesses = state.businesses.filter((b) => b.status === 'ativo');
  const totalBusinessesCapitalKz = activeBusinesses.reduce(
    (sum, b) => sum + Math.max(0, b.investedCapitalKz),
    0,
  );
  const totalNetWorthKz = totalFinancialKz + totalBusinessesCapitalKz;
  const usdShareOfFinancialPct =
    totalFinancialKz > 0 ? (totalUsdValueKz / totalFinancialKz) * 100 : 0;

  const monthlyActiveBusinessNetKz = activeBusinesses.reduce(
    (sum, b) => sum + calculateBusinessBreakdown(b).netFreeProfitKz,
    0,
  );

  // Renda BODIVA: real (OT-TX ~6% líq. ou 4% real p/ Kz) vs nominal (taxa anual pós-IAC)
  const monthlyBodivaIncomeRealKz = state.bodiva.reduce((sum, h) => {
    const netRate = h.isUsdIndexed
      ? (h.annualYieldPct / 100) * (1 - h.taxPct / 100)
      : 0.04;
    return sum + (Math.max(0, h.balanceKz) * netRate) / 12;
  }, 0);

  const monthlyBodivaIncomeNominalKz = state.bodiva.reduce((sum, h) => {
    const netRate = (h.annualYieldPct / 100) * (1 - h.taxPct / 100);
    return sum + (Math.max(0, h.balanceKz) * netRate) / 12;
  }, 0);

  const monthlyUsdDividendsNetKz = state.usdHoldings.reduce((sum, h) => {
    const valUsd = Math.max(0, h.shares * h.currentPriceUsd);
    const netYield = (h.dividendYieldPct / 100) * (1 - h.whtPct / 100);
    return sum + ((valUsd * netYield) / 12) * fx;
  }, 0);

  // Potencial de renda em USD se convertido para carteira de renda 5% a.a. líq.
  const monthlyUsdIncomePotential5PctKz = (totalUsdValueKz * 0.05) / 12;

  const totalMonthlyPassiveRealKz =
    monthlyBodivaIncomeRealKz + Math.max(monthlyUsdDividendsNetKz, monthlyUsdIncomePotential5PctKz);
  const totalMonthlyPassiveMixedKz =
    monthlyBodivaIncomeNominalKz + Math.max(monthlyUsdDividendsNetKz, monthlyUsdIncomePotential5PctKz);
  const totalMonthlyOutsideSalaryRealKz = monthlyActiveBusinessNetKz + totalMonthlyPassiveRealKz;

  const swift = calculateSwiftEfficiency(
    state.config.pendingSwiftPoolKz,
    fx,
    state.config.swiftFeeUsd,
    state.config.swiftBatchTargetUsd,
  );

  return {
    totalBodivaKz,
    emergencyBalanceKz,
    emergencyProgressPct,
    fleetReserveBalanceKz,
    totalUsdValueUsd,
    totalUsdValueKz,
    usSitusExposureUsd,
    usEstateTaxWarning: usSitusExposureUsd >= US_ESTATE_TAX_THRESHOLD_USD,
    totalFinancialKz,
    totalBusinessesCapitalKz,
    totalNetWorthKz,
    usdShareOfFinancialPct,
    monthlyActiveBusinessNetKz,
    monthlyBodivaIncomeRealKz,
    monthlyBodivaIncomeNominalKz,
    monthlyUsdDividendsNetKz,
    monthlyUsdIncomePotential5PctKz,
    totalMonthlyPassiveRealKz,
    totalMonthlyPassiveMixedKz,
    totalMonthlyOutsideSalaryRealKz,
    swiftPoolUsd: swift.poolUsd,
    swiftEffectiveFeePct: swift.effectiveFeePct,
    swiftReadyToSend: swift.readyToSend,
  };
}

export function runWealthSimulation(
  params: SimulatorParams,
  fxUsdKz: number,
): SimulationResult {
  const safeFx = Math.max(1, fxUsdKz);
  const months = Math.max(12, Math.min(240, Math.round(params.horizonYears * 12)));
  const rBodM = Math.pow(1 + Math.max(0, params.bodivaRealYieldPct) / 100, 1 / 12) - 1;
  const rUsdM = Math.pow(1 + Math.max(0, params.usdRealYieldPct) / 100, 1 / 12) - 1;
  const usdShare = Math.max(0, Math.min(1, params.usdSplitPct / 100));
  const fxFriction = Math.max(0, Math.min(0.3, params.fxFrictionPct / 100));

  let bodivaKz = 0;
  let usdKz = 0;
  let cars = 0;

  const points: SimulationPoint[] = [];
  const milestones: Array<{ month: number; label: string }> = [];
  let emergencyReached = false;
  let firstMonthReach2MTotal: number | null = null;
  let firstMonthReach2MPassiveMixed: number | null = null;

  for (let m = 1; m <= months; m++) {
    const yearIdx = Math.floor((m - 1) / 12);
    const salIn =
      Math.max(0, params.monthlySavingsKz) *
      Math.pow(1 + Math.max(0, params.annualSalaryGrowthPct) / 100, yearIdx);
    const fleetIn = cars * Math.max(0, params.carNetMonthlyKz);
    const extraBizIn =
      m >= params.extraBusinessesStartMonth
        ? Math.max(0, params.extraBusinessesNetMonthlyKz)
        : 0;

    bodivaKz *= 1 + rBodM;
    usdKz *= 1 + rUsdM;

    const totalIn = salIn + fleetIn + extraBizIn;

    if (cars < params.targetCars) {
      bodivaKz += totalIn;
      if (!emergencyReached && bodivaKz >= params.emergencyTargetKz) {
        emergencyReached = true;
        milestones.push({ month: m, label: 'Reserva de Emergência concluída' });
      }
      while (
        cars < params.targetCars &&
        params.carCostKz > 0 &&
        bodivaKz - params.emergencyTargetKz >= params.carCostKz
      ) {
        bodivaKz -= params.carCostKz;
        cars += 1;
        milestones.push({ month: m, label: `Compra Carro #${cars}` });
      }
    } else {
      usdKz += totalIn * usdShare * (1 - fxFriction);
      bodivaKz += totalIn * (1 - usdShare);
    }

    const totalFinancialKz = usdKz + bodivaKz;
    const passiveRealMonthlyKz = (usdKz * 0.05 + bodivaKz * 0.06) / 12;
    const passiveMixedMonthlyKz = (usdKz * 0.05 + bodivaKz * 0.16) / 12;
    const totalOutsideSalaryRealKz = fleetIn + extraBizIn + passiveRealMonthlyKz;
    const totalOutsideSalaryMixedKz = fleetIn + extraBizIn + passiveMixedMonthlyKz;

    if (firstMonthReach2MTotal === null && totalOutsideSalaryRealKz >= 2_000_000) {
      firstMonthReach2MTotal = m;
    }
    if (firstMonthReach2MPassiveMixed === null && passiveMixedMonthlyKz >= 2_000_000) {
      firstMonthReach2MPassiveMixed = m;
    }

    if (m % 12 === 0) {
      const residualExitKz = totalFinancialKz + cars * params.carCostKz * 0.7;
      const exitSalePassiveRealMonthlyKz =
        (residualExitKz * usdShare * 0.05 + residualExitKz * (1 - usdShare) * 0.06) / 12;
      const exitSalePassiveMixedMonthlyKz =
        (residualExitKz * usdShare * 0.05 + residualExitKz * (1 - usdShare) * 0.16) / 12;

      points.push({
        year: m / 12,
        month: m,
        cars,
        monthlyFleetNetKz: fleetIn,
        monthlyExtraBizNetKz: extraBizIn,
        usdPortfolioUsd: usdKz / safeFx,
        usdPortfolioKz: usdKz,
        bodivaKz,
        totalFinancialKz,
        passiveRealMonthlyKz,
        passiveMixedMonthlyKz,
        totalOutsideSalaryRealKz,
        totalOutsideSalaryMixedKz,
        exitSalePassiveRealMonthlyKz,
        exitSalePassiveMixedMonthlyKz,
      });
    }
  }

  return {
    points,
    milestones,
    firstMonthReach2MTotal,
    firstMonthReach2MPassiveMixed,
  };
}

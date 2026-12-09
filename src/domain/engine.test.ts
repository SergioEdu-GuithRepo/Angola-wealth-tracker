import { describe, expect, it } from 'vitest';
import {
  calculateBusinessBreakdown,
  calculateFleetWeeklySplit,
  calculatePortfolioSummary,
  calculateSwiftEfficiency,
  runWealthSimulation,
} from './engine';
import type { AppState, BusinessItem, SimulatorParams } from './types';

describe('calculateBusinessBreakdown', () => {
  it('calculates realistic Yango car net profit after maintenance, other costs, and replacement reserve', () => {
    const car: BusinessItem = {
      id: 'car-1',
      name: 'Suzuki S-Presso #1',
      kind: 'frota_carro',
      status: 'ativo',
      investedCapitalKz: 10_000_000,
      grossMonthlyRevenueKz: 500_000,
      maintenanceReservePct: 18,
      replacementReservePct: 20,
      otherCostsPct: 12,
      notes: '',
    };

    const res = calculateBusinessBreakdown(car);
    expect(res.maintenanceKz).toBe(90_000);
    expect(res.replacementKz).toBe(100_000);
    expect(res.otherCostsKz).toBe(60_000);
    expect(res.blindedReserveKz).toBe(250_000);
    expect(res.netFreeProfitKz).toBe(250_000);
    expect(res.annualizedCashOnCashPct).toBeCloseTo(30, 2);
  });

  it('clamps negative net profit to zero if reserves exceed 100%', () => {
    const badBiz: BusinessItem = {
      id: 'bad',
      name: 'Teste',
      kind: 'comercio_importacao',
      status: 'ativo',
      investedCapitalKz: 2_000_000,
      grossMonthlyRevenueKz: 100_000,
      maintenanceReservePct: 70,
      replacementReservePct: 20,
      otherCostsPct: 25,
      notes: '',
    };

    const res = calculateBusinessBreakdown(badBiz);
    expect(res.netFreeProfitKz).toBe(0);
    expect(res.annualizedCashOnCashPct).toBe(0);
  });

  it('handles zero-capital service businesses cleanly without Infinity', () => {
    const service: BusinessItem = {
      id: 'svc-1',
      name: 'Consultoria Remota USD',
      kind: 'servicos',
      status: 'ativo',
      investedCapitalKz: 0,
      grossMonthlyRevenueKz: 600_000,
      maintenanceReservePct: 10,
      replacementReservePct: 0,
      otherCostsPct: 10,
      notes: '',
    };

    const res = calculateBusinessBreakdown(service);
    expect(res.netFreeProfitKz).toBe(480_000);
    expect(res.annualizedCashOnCashPct).toBe(0);
  });
});

describe('calculateFleetWeeklySplit', () => {
  it('splits weekly car inflow into 50% blinded reserve and 50% free profit', () => {
    const split = calculateFleetWeeklySplit(125_000);
    expect(split.maintenanceKz).toBe(22_500);
    expect(split.insuranceGpsKz).toBe(15_000);
    expect(split.replacementKz).toBe(25_000);
    expect(split.blindedTotalKz).toBe(62_500);
    expect(split.freeProfitKz).toBe(62_500);
  });
});

describe('calculateSwiftEfficiency', () => {
  it('flags small transfers as inefficient and large grouped batches as ready', () => {
    const small = calculateSwiftEfficiency(300_000, 930, 40, 3_000);
    expect(small.poolUsd).toBeCloseTo(322.58, 1);
    expect(small.effectiveFeePct).toBeGreaterThan(12);
    expect(small.readyToSend).toBe(false);

    const batched = calculateSwiftEfficiency(3_000_000, 930, 40, 3_000);
    expect(batched.poolUsd).toBeCloseTo(3225.8, 1);
    expect(batched.effectiveFeePct).toBeLessThan(1.5);
    expect(batched.readyToSend).toBe(true);
  });
});

describe('runWealthSimulation', () => {
  it('matches the audited 750k Kz/month 6-car plan timeline and 10-year targets', () => {
    const params: SimulatorParams = {
      monthlySavingsKz: 750_000,
      annualSalaryGrowthPct: 0,
      targetCars: 6,
      carCostKz: 10_000_000,
      carNetMonthlyKz: 235_000,
      extraBusinessesNetMonthlyKz: 0,
      extraBusinessesStartMonth: 13,
      usdSplitPct: 65,
      bodivaRealYieldPct: 4.0,
      usdRealYieldPct: 6.5,
      fxFrictionPct: 2.5,
      emergencyTargetKz: 3_000_000,
      horizonYears: 12,
    };

    const result = runWealthSimulation(params, 930);
    const car1 = result.milestones.find((m) => m.label === 'Compra Carro #1');
    const car6 = result.milestones.find((m) => m.label === 'Compra Carro #6');
    expect(car1?.month).toBe(17);
    expect(car6?.month).toBe(53);

    const year10 = result.points.find((p) => p.year === 10);
    expect(year10).toBeDefined();
    expect(year10!.cars).toBe(6);
    expect(year10!.usdPortfolioUsd).toBeGreaterThan(110_000);
    expect(year10!.totalFinancialKz).toBeGreaterThan(165_000_000);
    expect(year10!.totalOutsideSalaryRealKz).toBeGreaterThan(2_100_000);
  });

  it('accelerates wealth when parallel businesses (comércio/imóveis/serviços) are added', () => {
    const base: SimulatorParams = {
      monthlySavingsKz: 750_000,
      annualSalaryGrowthPct: 0,
      targetCars: 6,
      carCostKz: 10_000_000,
      carNetMonthlyKz: 235_000,
      extraBusinessesNetMonthlyKz: 0,
      extraBusinessesStartMonth: 13,
      usdSplitPct: 65,
      bodivaRealYieldPct: 4.0,
      usdRealYieldPct: 6.5,
      fxFrictionPct: 2.5,
      emergencyTargetKz: 3_000_000,
      horizonYears: 10,
    };

    const withExtra: SimulatorParams = {
      ...base,
      extraBusinessesNetMonthlyKz: 500_000,
      extraBusinessesStartMonth: 12,
    };

    const rBase = runWealthSimulation(base, 930);
    const rExtra = runWealthSimulation(withExtra, 930);
    const y10Base = rBase.points.find((p) => p.year === 10)!;
    const y10Extra = rExtra.points.find((p) => p.year === 10)!;

    expect(y10Extra.totalFinancialKz).toBeGreaterThan(y10Base.totalFinancialKz + 60_000_000);
  });
});

describe('calculatePortfolioSummary', () => {
  it('detects US Estate Tax exposure above $60,000 ONLY on US-situs assets', () => {
    const state: AppState = {
      version: 1,
      updatedAt: '2026-12-09',
      config: {
        monthlySalaryKz: 1_500_000,
        monthlySavingsKz: 750_000,
        targetPassiveMinKz: 2_000_000,
        targetPassiveMaxKz: 3_000_000,
        fxUsdKz: 930,
        emergencyTargetKz: 3_000_000,
        swiftFeeUsd: 40,
        swiftBatchTargetUsd: 3_000,
        pendingSwiftPoolKz: 1_000_000,
        simulator: {
          monthlySavingsKz: 750_000,
          annualSalaryGrowthPct: 0,
          targetCars: 6,
          carCostKz: 10_000_000,
          carNetMonthlyKz: 235_000,
          extraBusinessesNetMonthlyKz: 0,
          extraBusinessesStartMonth: 13,
          usdSplitPct: 65,
          bodivaRealYieldPct: 4,
          usdRealYieldPct: 6.5,
          fxFrictionPct: 2.5,
          emergencyTargetKz: 3_000_000,
          horizonYears: 12,
        },
      },
      businesses: [],
      bodiva: [
        {
          id: 'b1',
          name: 'Reserva Liquidez',
          kind: 'reserva_liquidez',
          institution: 'BFA',
          balanceKz: 3_000_000,
          annualYieldPct: 16,
          taxPct: 10,
          isUsdIndexed: false,
        },
      ],
      usdHoldings: [
        {
          id: 'u1',
          ticker: 'CSPX',
          name: 'iShares Core S&P 500 UCITS',
          category: 'etf_irlanda_acum',
          shares: 100,
          avgPriceUsd: 700,
          currentPriceUsd: 780,
          dividendYieldPct: 0,
          whtPct: 15,
          isUsSitus: false,
        },
      ],
      ledger: [],
    };

    const safeSummary = calculatePortfolioSummary(state);
    expect(safeSummary.totalUsdValueUsd).toBe(78_000);
    expect(safeSummary.usSitusExposureUsd).toBe(0);
    expect(safeSummary.usEstateTaxWarning).toBe(false);

    const riskyState: AppState = {
      ...state,
      usdHoldings: [
        {
          id: 'u2',
          ticker: 'MCD',
          name: 'McDonalds',
          category: 'acao_eua_direta',
          shares: 250,
          avgPriceUsd: 270,
          currentPriceUsd: 280,
          dividendYieldPct: 2.72,
          whtPct: 30,
          isUsSitus: true,
        },
      ],
    };

    const riskySummary = calculatePortfolioSummary(riskyState);
    expect(riskySummary.usSitusExposureUsd).toBe(70_000);
    expect(riskySummary.usEstateTaxWarning).toBe(true);
  });
});

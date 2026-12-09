export type BusinessKind =
  | 'frota_carro'
  | 'frota_moto'
  | 'comercio_importacao'
  | 'imovel_quartos'
  | 'servicos';

export interface BusinessItem {
  id: string;
  name: string;
  kind: BusinessKind;
  status: 'ativo' | 'planeado';
  investedCapitalKz: number;
  grossMonthlyRevenueKz: number;
  maintenanceReservePct: number; // % manutenção / custos variáveis
  replacementReservePct: number; // % depreciação / reposição do bem
  otherCostsPct: number; // % seguro, GPS, vacância, gestor, impostos
  notes: string;
}

export type BodivaKind =
  | 'reserva_liquidez'
  | 'fundo_frota'
  | 'bt'
  | 'ot_nr'
  | 'ot_tx_usd'
  | 'fundo_imobiliario';

export interface BodivaHolding {
  id: string;
  name: string;
  kind: BodivaKind;
  institution: string;
  balanceKz: number;
  annualYieldPct: number;
  taxPct: number;
  isUsdIndexed: boolean;
  maturityDate?: string;
}

export type UsdAssetCategory =
  | 'etf_irlanda_acum'
  | 'etf_irlanda_renda'
  | 'etf_irlanda_tbills'
  | 'acao_eua_direta';

export interface UsdHolding {
  id: string;
  ticker: string;
  name: string;
  category: UsdAssetCategory;
  shares: number;
  avgPriceUsd: number;
  currentPriceUsd: number;
  dividendYieldPct: number;
  whtPct: number; // 15% ETF Irlanda, 0% T-Bills Irlanda, 30% Ação EUA direta
  isUsSitus: boolean;
}

export type LedgerCategory =
  | 'salario_aporte'
  | 'frota_receita'
  | 'negocio_receita'
  | 'manutencao_frota'
  | 'aporte_bodiva'
  | 'remessa_usd'
  | 'dividendo_juro';

export interface LedgerEntry {
  id: string;
  date: string; // YYYY-MM-DD
  category: LedgerCategory;
  amountKz: number;
  amountUsd?: number;
  businessId?: string;
  note: string;
}

export interface SimulatorParams {
  monthlySavingsKz: number;
  annualSalaryGrowthPct: number;
  targetCars: number;
  carCostKz: number;
  carNetMonthlyKz: number;
  extraBusinessesNetMonthlyKz: number; // Comércio/Importação, Imóveis/Quartos, Serviços
  extraBusinessesStartMonth: number;
  usdSplitPct: number; // ex: 65%
  bodivaRealYieldPct: number; // ex: 4.0%
  usdRealYieldPct: number; // ex: 6.5%
  fxFrictionPct: number; // ex: 2.5%
  emergencyTargetKz: number;
  horizonYears: number;
}

export interface PlanConfig {
  monthlySalaryKz: number;
  monthlySavingsKz: number;
  targetPassiveMinKz: number;
  targetPassiveMaxKz: number;
  fxUsdKz: number;
  emergencyTargetKz: number;
  swiftFeeUsd: number;
  swiftBatchTargetUsd: number;
  pendingSwiftPoolKz: number;
  simulator: SimulatorParams;
}

export interface AppState {
  version: number;
  updatedAt: string;
  config: PlanConfig;
  businesses: BusinessItem[];
  bodiva: BodivaHolding[];
  usdHoldings: UsdHolding[];
  ledger: LedgerEntry[];
}

export interface BusinessCashflowBreakdown {
  grossKz: number;
  maintenanceKz: number;
  replacementKz: number;
  otherCostsKz: number;
  blindedReserveKz: number;
  netFreeProfitKz: number;
  annualizedCashOnCashPct: number;
}

export interface PortfolioSummary {
  totalBodivaKz: number;
  emergencyBalanceKz: number;
  emergencyProgressPct: number;
  fleetReserveBalanceKz: number;
  totalUsdValueUsd: number;
  totalUsdValueKz: number;
  usSitusExposureUsd: number;
  usEstateTaxWarning: boolean;
  totalFinancialKz: number;
  totalBusinessesCapitalKz: number;
  totalNetWorthKz: number;
  usdShareOfFinancialPct: number;
  monthlyActiveBusinessNetKz: number;
  monthlyBodivaIncomeRealKz: number;
  monthlyBodivaIncomeNominalKz: number;
  monthlyUsdDividendsNetKz: number;
  monthlyUsdIncomePotential5PctKz: number;
  totalMonthlyPassiveRealKz: number;
  totalMonthlyPassiveMixedKz: number;
  totalMonthlyOutsideSalaryRealKz: number;
  swiftPoolUsd: number;
  swiftEffectiveFeePct: number;
  swiftReadyToSend: boolean;
}

export interface SimulationPoint {
  year: number;
  month: number;
  cars: number;
  monthlyFleetNetKz: number;
  monthlyExtraBizNetKz: number;
  usdPortfolioUsd: number;
  usdPortfolioKz: number;
  bodivaKz: number;
  totalFinancialKz: number;
  passiveRealMonthlyKz: number;
  passiveMixedMonthlyKz: number;
  totalOutsideSalaryRealKz: number;
  totalOutsideSalaryMixedKz: number;
  exitSalePassiveRealMonthlyKz: number;
  exitSalePassiveMixedMonthlyKz: number;
}

export interface SimulationResult {
  points: SimulationPoint[];
  milestones: Array<{ month: number; label: string }>;
  firstMonthReach2MTotal: number | null;
  firstMonthReach2MPassiveMixed: number | null;
}

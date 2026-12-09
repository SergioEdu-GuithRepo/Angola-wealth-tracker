import writeXlsxFile from 'write-excel-file/browser';
import { calculateBusinessBreakdown, calculatePortfolioSummary, runWealthSimulation } from './engine';
import {
  BODIVA_KIND_LABELS,
  BUSINESS_KIND_LABELS,
  LEDGER_CATEGORY_LABELS,
  USD_CATEGORY_LABELS,
} from './format';
import type { AppState } from './types';

type Cell = {
  value: string | number | boolean | null;
  fontWeight?: 'bold';
  format?: string;
  backgroundColor?: string;
  color?: string;
};

const HEADER_STYLE = {
  fontWeight: 'bold' as const,
  backgroundColor: '#0f172a',
  color: '#ffffff',
};

const KZ_FMT = '#,##0 "Kz"';
const USD_FMT = '"US$" #,##0.00';
const PCT_FMT = '0.0"%"';

export async function exportStateToExcel(state: AppState): Promise<void> {
  const summary = calculatePortfolioSummary(state);
  const sim = runWealthSimulation(state.config.simulator, state.config.fxUsdKz);
  const fx = state.config.fxUsdKz;

  // Sheet 1: Dashboard
  const resumoSheet: Cell[][] = [
    [{ value: 'KWANZA WEALTH OS · RELATÓRIO PATRIMONIAL', ...HEADER_STYLE }, { value: '', ...HEADER_STYLE }],
    [{ value: 'Indicador', ...HEADER_STYLE }, { value: 'Valor Atual', ...HEADER_STYLE }],
    [{ value: 'Salário Mensal' }, { value: state.config.monthlySalaryKz, format: KZ_FMT }],
    [{ value: 'Aporte Mensal do Salário' }, { value: state.config.monthlySavingsKz, format: KZ_FMT }],
    [{ value: 'Câmbio Referência (Kz/US$)' }, { value: fx, format: '#,##0.00' }],
    [{ value: 'Meta Renda Passiva Mínima' }, { value: state.config.targetPassiveMinKz, format: KZ_FMT }],
    [{ value: 'Meta Renda Passiva Máxima' }, { value: state.config.targetPassiveMaxKz, format: KZ_FMT }],
    [{ value: 'Reserva de Emergência Atual' }, { value: summary.emergencyBalanceKz, format: KZ_FMT }],
    [{ value: 'Total BODIVA & Fundos (Kz)' }, { value: summary.totalBodivaKz, format: KZ_FMT }],
    [{ value: 'Total Cofre Dólar (US$)' }, { value: summary.totalUsdValueUsd, format: USD_FMT }],
    [{ value: 'Total Cofre Dólar (em Kz)' }, { value: summary.totalUsdValueKz, format: KZ_FMT }],
    [{ value: 'Capital em Negócios Ativos' }, { value: summary.totalBusinessesCapitalKz, format: KZ_FMT }],
    [{ value: 'Patrimônio Líquido Total', fontWeight: 'bold' }, { value: summary.totalNetWorthKz, fontWeight: 'bold', format: KZ_FMT }],
    [{ value: 'Lucro Mensal Negócios Ativos' }, { value: summary.monthlyActiveBusinessNetKz, format: KZ_FMT }],
    [{ value: 'Renda Passiva Mensal (Real USD/OT-TX)' }, { value: summary.totalMonthlyPassiveRealKz, format: KZ_FMT }],
    [{ value: 'Renda Passiva Mensal (Misto c/ OT Kz)' }, { value: summary.totalMonthlyPassiveMixedKz, format: KZ_FMT }],
    [{ value: 'Exposição US-Situs (Limite US$ 60k)' }, { value: summary.usSitusExposureUsd, format: USD_FMT }],
  ];

  // Sheet 2: Negócios Paralelos
  const negociosSheet: Cell[][] = [
    [
      { value: 'Nome', ...HEADER_STYLE },
      { value: 'Tipo', ...HEADER_STYLE },
      { value: 'Estado', ...HEADER_STYLE },
      { value: 'Capital Investido', ...HEADER_STYLE },
      { value: 'Receita Bruta/mês', ...HEADER_STYLE },
      { value: 'Provisões/Custos', ...HEADER_STYLE },
      { value: 'Lucro Líq. Livre/mês', ...HEADER_STYLE },
      { value: 'Retorno Anual (%)', ...HEADER_STYLE },
      { value: 'Notas', ...HEADER_STYLE },
    ],
    ...state.businesses.map((b) => {
      const br = calculateBusinessBreakdown(b);
      return [
        { value: b.name },
        { value: BUSINESS_KIND_LABELS[b.kind] },
        { value: b.status === 'ativo' ? 'Ativo' : 'Planeado' },
        { value: b.investedCapitalKz, format: KZ_FMT },
        { value: br.grossKz, format: KZ_FMT },
        { value: br.blindedReserveKz, format: KZ_FMT },
        { value: br.netFreeProfitKz, format: KZ_FMT },
        { value: Number(br.annualizedCashOnCashPct.toFixed(1)), format: PCT_FMT },
        { value: b.notes },
      ];
    }),
  ];

  // Sheet 3: BODIVA & Fundos Kz
  const bodivaSheet: Cell[][] = [
    [
      { value: 'Ativo / Fundo', ...HEADER_STYLE },
      { value: 'Categoria', ...HEADER_STYLE },
      { value: 'Instituição', ...HEADER_STYLE },
      { value: 'Saldo Atual (Kz)', ...HEADER_STYLE },
      { value: 'Taxa Bruta (% a.a.)', ...HEADER_STYLE },
      { value: 'Imposto IAC (%)', ...HEADER_STYLE },
      { value: 'Indexado USD?', ...HEADER_STYLE },
    ],
    ...state.bodiva.map((h) => [
      { value: h.name },
      { value: BODIVA_KIND_LABELS[h.kind] },
      { value: h.institution },
      { value: h.balanceKz, format: KZ_FMT },
      { value: h.annualYieldPct, format: PCT_FMT },
      { value: h.taxPct, format: PCT_FMT },
      { value: h.isUsdIndexed ? 'Sim' : 'Não' },
    ]),
  ];

  // Sheet 4: Dólar IBKR
  const usdSheet: Cell[][] = [
    [
      { value: 'Ticker', ...HEADER_STYLE },
      { value: 'Nome', ...HEADER_STYLE },
      { value: 'Categoria', ...HEADER_STYLE },
      { value: 'Cotas', ...HEADER_STYLE },
      { value: 'Preço Atual (US$)', ...HEADER_STYLE },
      { value: 'Valor (US$)', ...HEADER_STYLE },
      { value: 'Valor (Kz)', ...HEADER_STYLE },
      { value: 'Retenção IR EUA (%)', ...HEADER_STYLE },
      { value: 'US-Situs?', ...HEADER_STYLE },
    ],
    ...state.usdHoldings.map((h) => {
      const valUsd = h.shares * h.currentPriceUsd;
      return [
        { value: h.ticker },
        { value: h.name },
        { value: USD_CATEGORY_LABELS[h.category] },
        { value: h.shares },
        { value: h.currentPriceUsd, format: USD_FMT },
        { value: valUsd, format: USD_FMT },
        { value: valUsd * fx, format: KZ_FMT },
        { value: h.whtPct, format: PCT_FMT },
        { value: h.isUsSitus ? 'Sim (Alerta 60k)' : 'Não (Isento)' },
      ];
    }),
  ];

  // Sheet 5: Projeção
  const projSheet: Cell[][] = [
    [
      { value: 'Ano', ...HEADER_STYLE },
      { value: 'Carros Ativos', ...HEADER_STYLE },
      { value: 'Lucro Frota/mês', ...HEADER_STYLE },
      { value: 'Outros Neg./mês', ...HEADER_STYLE },
      { value: 'Carteira USD (US$)', ...HEADER_STYLE },
      { value: 'BODIVA (Kz)', ...HEADER_STYLE },
      { value: 'Total Financeiro (Kz)', ...HEADER_STYLE },
      { value: 'Só Div/Juros REAL/mês', ...HEADER_STYLE },
      { value: 'Só Div/Juros Misto/mês', ...HEADER_STYLE },
      { value: 'Total Fora Salário (REAL)', ...HEADER_STYLE },
    ],
    ...sim.points.map((p) => [
      { value: p.year },
      { value: p.cars },
      { value: Math.round(p.monthlyFleetNetKz), format: KZ_FMT },
      { value: Math.round(p.monthlyExtraBizNetKz), format: KZ_FMT },
      { value: Math.round(p.usdPortfolioUsd), format: USD_FMT },
      { value: Math.round(p.bodivaKz), format: KZ_FMT },
      { value: Math.round(p.totalFinancialKz), format: KZ_FMT },
      { value: Math.round(p.passiveRealMonthlyKz), format: KZ_FMT },
      { value: Math.round(p.passiveMixedMonthlyKz), format: KZ_FMT },
      { value: Math.round(p.totalOutsideSalaryRealKz), format: KZ_FMT },
    ]),
  ];

  // Sheet 6: Lançamentos
  const ledgerSheet: Cell[][] = [
    [
      { value: 'Data', ...HEADER_STYLE },
      { value: 'Categoria', ...HEADER_STYLE },
      { value: 'Valor (Kz)', ...HEADER_STYLE },
      { value: 'Valor (US$)', ...HEADER_STYLE },
      { value: 'Descrição', ...HEADER_STYLE },
    ],
    ...state.ledger.map((tx) => [
      { value: tx.date },
      { value: LEDGER_CATEGORY_LABELS[tx.category] },
      { value: tx.amountKz, format: KZ_FMT },
      { value: tx.amountUsd ?? 0, format: USD_FMT },
      { value: tx.note },
    ]),
  ];

  await writeXlsxFile([
    { sheet: 'Dashboard', data: resumoSheet, columns: [{ width: 38 }, { width: 22 }] },
    {
      sheet: 'Negocios Paralelos',
      data: negociosSheet,
      columns: [
        { width: 32 },
        { width: 26 },
        { width: 12 },
        { width: 18 },
        { width: 18 },
        { width: 18 },
        { width: 20 },
        { width: 16 },
        { width: 40 },
      ],
    },
    {
      sheet: 'BODIVA e Fundos Kz',
      data: bodivaSheet,
      columns: [
        { width: 36 },
        { width: 28 },
        { width: 24 },
        { width: 20 },
        { width: 18 },
        { width: 14 },
        { width: 14 },
      ],
    },
    {
      sheet: 'Cofre Dolar IBKR',
      data: usdSheet,
      columns: [
        { width: 12 },
        { width: 36 },
        { width: 30 },
        { width: 10 },
        { width: 16 },
        { width: 16 },
        { width: 18 },
        { width: 16 },
        { width: 18 },
      ],
    },
    {
      sheet: 'Projecao 12 Anos',
      data: projSheet,
      columns: [
        { width: 8 },
        { width: 14 },
        { width: 18 },
        { width: 18 },
        { width: 18 },
        { width: 18 },
        { width: 20 },
        { width: 22 },
        { width: 22 },
        { width: 22 },
      ],
    },
    {
      sheet: 'Lancamentos',
      data: ledgerSheet,
      columns: [
        { width: 14 },
        { width: 28 },
        { width: 18 },
        { width: 16 },
        { width: 44 },
      ],
    },
  ]).toFile(`Kwanza_Wealth_OS_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

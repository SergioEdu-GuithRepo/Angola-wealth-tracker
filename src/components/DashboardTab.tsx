import {
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Download,
  Landmark,
  PlusCircle,
  Settings,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { formatKz, formatKzCompact, formatPct, formatUsd } from '../domain/format';
import type { AppState, PortfolioSummary, SimulationResult } from '../domain/types';

interface DashboardTabProps {
  state: AppState;
  summary: PortfolioSummary;
  simulation: SimulationResult;
  onQuickAdd: () => void;
  onOpenSettings: () => void;
  onExportExcel: () => void;
  onGoToTab: (tab: 'businesses' | 'portfolio' | 'simulator' | 'ledger') => void;
}

export function DashboardTab({
  state,
  summary,
  simulation,
  onQuickAdd,
  onOpenSettings,
  onExportExcel,
  onGoToTab,
}: DashboardTabProps) {
  const { config } = state;
  const targetMin = Math.max(1, config.targetPassiveMinKz);
  const goalProgressPassivePct = Math.min(
    100,
    (summary.totalMonthlyPassiveRealKz / targetMin) * 100,
  );
  const goalProgressTotalPct = Math.min(
    100,
    (summary.totalMonthlyOutsideSalaryRealKz / targetMin) * 100,
  );

  const year10 = simulation.points.find((p) => p.year === 10) ?? simulation.points.at(-1);
  const year12 = simulation.points.find((p) => p.year === 12) ?? simulation.points.at(-1);

  // SVG chart dimensions
  const chartPoints = simulation.points;
  const maxVal = Math.max(
    1,
    ...chartPoints.map((p) => Math.max(p.totalOutsideSalaryMixedKz, config.targetPassiveMaxKz)),
  );
  const W = 560;
  const H = 190;
  const padL = 12;
  const padR = 12;
  const padT = 16;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xAt = (idx: number) =>
    chartPoints.length > 1
      ? padL + (idx / (chartPoints.length - 1)) * plotW
      : padL + plotW / 2;
  const yAt = (val: number) => padT + plotH - (val / maxVal) * plotH;

  const totalPath = chartPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.totalOutsideSalaryRealKz).toFixed(1)}`)
    .join(' ');
  const passivePath = chartPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.passiveMixedMonthlyKz).toFixed(1)}`)
    .join(' ');
  const targetY = yAt(config.targetPassiveMinKz);

  return (
    <div className="stack">
      {/* Hero Summary Card */}
      <section className="card card-hero" aria-label="Resumo patrimonial">
        <div className="row-between">
          <div>
            <div className="kpi-label" style={{ color: '#a7f3d0' }}>
              Património Total (3 Motores)
            </div>
            <div className="kpi-value num">{formatKz(summary.totalNetWorthKz)}</div>
            <div className="muted num">
              ≈ {formatUsd(summary.totalNetWorthKz / config.fxUsdKz)} · Câmbio{' '}
              {formatKz(config.fxUsdKz)}/US$
            </div>
          </div>
          <div className="header-actions">
            <button type="button" className="btn btn-sm" onClick={onOpenSettings}>
              <Settings size={15} aria-hidden="true" />
              Ajustar Plano
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={onExportExcel}>
              <Download size={15} aria-hidden="true" />
              Excel
            </button>
          </div>
        </div>

        <hr className="divider" style={{ borderColor: 'rgba(255,255,255,0.14)' }} />

        <div className="stack" style={{ gap: '0.65rem' }}>
          <div>
            <div className="row-between" style={{ marginBlockEnd: '0.25rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Renda Fora do Salário vs. Meta ({formatKzCompact(config.targetPassiveMinKz)}–
                {formatKzCompact(config.targetPassiveMaxKz)}/mês)
              </span>
              <strong className="num" style={{ fontSize: '0.85rem', color: '#6ee7b7' }}>
                {formatKzCompact(summary.totalMonthlyOutsideSalaryRealKz)}/mês (
                {formatPct(goalProgressTotalPct)})
              </strong>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${Math.max(2, goalProgressTotalPct)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="row-between" style={{ marginBlockEnd: '0.25rem' }}>
              <span style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                Só Dividendos &amp; Juros Financeiros (100% passivo)
              </span>
              <span className="num" style={{ fontSize: '0.8rem', color: '#fde68a' }}>
                {formatKzCompact(summary.totalMonthlyPassiveRealKz)} real ·{' '}
                {formatKzCompact(summary.totalMonthlyPassiveMixedKz)} misto (
                {formatPct(goalProgressPassivePct)})
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill progress-fill-gold"
                style={{ width: `${Math.max(1.5, goalProgressPassivePct)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <div className="grid-2">
        <button type="button" className="btn btn-primary" onClick={onQuickAdd}>
          <PlusCircle size={18} aria-hidden="true" />
          Novo Lançamento (Salário / Frota / Aporte)
        </button>
        <button type="button" className="btn" onClick={() => onGoToTab('simulator')}>
          <TrendingUp size={18} aria-hidden="true" />
          Abrir Simulador Interativo (12 Anos)
        </button>
      </div>

      {/* Smart Alerts */}
      <div className="stack" style={{ gap: '0.6rem' }}>
        {summary.emergencyProgressPct < 100 ? (
          <div className="alert alert-warn" role="status">
            <ShieldCheck size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Fase 1 — Reserva de Emergência ({formatPct(summary.emergencyProgressPct, 0)}):</strong>{' '}
              tem <span className="num">{formatKz(summary.emergencyBalanceKz)}</span> de{' '}
              <span className="num">{formatKz(config.emergencyTargetKz)}</span>. Faltam{' '}
              <strong className="num">
                {formatKz(Math.max(0, config.emergencyTargetKz - summary.emergencyBalanceKz))}
              </strong>{' '}
              antes de comprar o 1º carro/negócio.
            </div>
          </div>
        ) : (
          <div className="alert alert-success" role="status">
            <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Reserva de Emergência concluída!</strong> Pode canalizar o excedente da
              BODIVA para o Motor 1 (Negócios/Frota) e Motor 3 (Dólar IBKR).
            </div>
          </div>
        )}

        {summary.usEstateTaxWarning && (
          <div className="alert alert-danger" role="alert">
            <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Alerta US Estate Tax:</strong> tem{' '}
              <strong className="num">{formatUsd(summary.usSitusExposureUsd)}</strong> em ativos
              US-situs diretos (acima de US$ 60.000). Prefira ETFs Irlandeses (UCITS) na IBKR.
            </div>
          </div>
        )}

        {config.pendingSwiftPoolKz > 0 && (
          <div
            className={`alert ${summary.swiftReadyToSend ? 'alert-success' : 'alert-warn'}`}
            role="status"
          >
            <ArrowUpRight size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Lote SWIFT para IBKR:</strong>{' '}
              <span className="num">{formatUsd(summary.swiftPoolUsd, 0)}</span> acumulados (taxa
              efetiva de <strong className="num">{formatPct(summary.swiftEffectiveFeePct)}</strong>).{' '}
              {summary.swiftReadyToSend
                ? 'Lote pronto! Pode enviar via SWIFT bancário em seu nome.'
                : `Continue a acumular até ${formatUsd(config.swiftBatchTargetUsd)} para manter o SWIFT barato.`}
            </div>
          </div>
        )}
      </div>

      {/* 3 Engines Breakdown */}
      <section className="grid-3" aria-label="Resumo dos 3 Motores">
        <article className="card">
          <div className="row-between">
            <span className="kpi-label">Motor 1 · Negócios</span>
            <Briefcase size={16} aria-hidden="true" color="var(--gold)" />
          </div>
          <div className="kpi-value num">{formatKzCompact(summary.monthlyActiveBusinessNetKz)}</div>
          <div className="kpi-sub">
            Lucro líquido/mês ({state.businesses.filter((b) => b.status === 'ativo').length} ativos ·{' '}
            {formatKzCompact(summary.totalBusinessesCapitalKz)} alocados)
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginBlockStart: '0.65rem', width: '100%' }}
            onClick={() => onGoToTab('businesses')}
          >
            Gerir Frota &amp; Negócios
          </button>
        </article>

        <article className="card">
          <div className="row-between">
            <span className="kpi-label">Motor 2 · BODIVA Kz</span>
            <Landmark size={16} aria-hidden="true" color="var(--brand)" />
          </div>
          <div className="kpi-value num">{formatKzCompact(summary.totalBodivaKz)}</div>
          <div className="kpi-sub">
            Juro líq. est.: {formatKzCompact(summary.monthlyBodivaIncomeNominalKz)}/mês nom. ·{' '}
            {formatKzCompact(summary.fleetReserveBalanceKz)} blindado frota
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginBlockStart: '0.65rem', width: '100%' }}
            onClick={() => onGoToTab('portfolio')}
          >
            Ver Títulos &amp; Fundos
          </button>
        </article>

        <article className="card">
          <div className="row-between">
            <span className="kpi-label">Motor 3 · Dólar IBKR</span>
            <TrendingUp size={16} aria-hidden="true" color="var(--blue)" />
          </div>
          <div className="kpi-value num">{formatUsd(summary.totalUsdValueUsd)}</div>
          <div className="kpi-sub">
            ≈ {formatKzCompact(summary.totalUsdValueKz)} ({formatPct(summary.usdShareOfFinancialPct, 0)}{' '}
            da carteira financeira)
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginBlockStart: '0.65rem', width: '100%' }}
            onClick={() => onGoToTab('portfolio')}
          >
            Gerir ETFs &amp; SWIFT
          </button>
        </article>
      </section>

      {/* Projected Trajectory Preview */}
      <section className="card" aria-label="Trajetória projetada para 12 anos">
        <div className="card-header">
          <div>
            <h2 className="section-title">Trajetória do Plano ({config.simulator.monthlySavingsKz / 1000}k Kz/mês + {config.simulator.targetCars} Carros)</h2>
            <p className="muted" style={{ margin: '0.2rem 0 0' }}>
              Linha verde: renda total fora do salário (REAL) · Linha dourada: só dividendos/juros
              (Misto)
            </p>
          </div>
          {simulation.firstMonthReach2MTotal && (
            <span className="badge badge-brand">
              2M/mês no Ano {(simulation.firstMonthReach2MTotal / 12).toFixed(1).replace('.', ',')}
            </span>
          )}
        </div>

        <div className="chart-box">
          <svg
            className="chart-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Gráfico de evolução da renda mensal projetada ao longo de 12 anos"
          >
            {/* Target 2M dashed line */}
            <line
              x1={padL}
              y1={targetY}
              x2={W - padR}
              y2={targetY}
              stroke="#10b981"
              strokeWidth="1.2"
              strokeDasharray="5 4"
              opacity="0.7"
            />
            <text x={padL + 4} y={targetY - 5} fill="#10b981" fontSize="10" fontWeight="700">
              Meta {formatKzCompact(config.targetPassiveMinKz)}/mês
            </text>

            {/* Total Outside Salary Path */}
            <path d={totalPath} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />

            {/* Financial Passive Path */}
            <path
              d={passivePath}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* X axis year labels */}
            {chartPoints.map((p, i) => (
              <g key={p.year}>
                <circle cx={xAt(i)} cy={yAt(p.totalOutsideSalaryRealKz)} r="3.5" fill="#10b981" />
                <circle cx={xAt(i)} cy={yAt(p.passiveMixedMonthlyKz)} r="3" fill="#f59e0b" />
                <text
                  x={xAt(i)}
                  y={H - 6}
                  textAnchor="middle"
                  fill="currentColor"
                  opacity="0.65"
                  fontSize="10"
                >
                  A{p.year}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="grid-2" style={{ marginBlockStart: '0.75rem' }}>
          {year10 && (
            <div className="split-cell">
              <span>Projeção Ano 10 ({year10.cars} carros)</span>
              <strong className="num">
                {formatKzCompact(year10.totalOutsideSalaryRealKz)}/mês total ·{' '}
                {formatKzCompact(year10.passiveMixedMonthlyKz)} só fin.
              </strong>
              <span className="num">
                Carteira Fin.: {formatKzCompact(year10.totalFinancialKz)} (
                {formatUsd(year10.usdPortfolioUsd)} em USD)
              </span>
            </div>
          )}
          {year12 && (
            <div className="split-cell">
              <span>Projeção Ano 12 (Vendendo frota p/ 100% passivo)</span>
              <strong className="num">
                {formatKzCompact(year12.exitSalePassiveMixedMonthlyKz)}/mês só dividendos/juros
              </strong>
              <span className="num">
                ({formatKzCompact(year12.exitSalePassiveRealMonthlyKz)}/mês 100% real em USD/OT-TX)
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Budget Rule Reminder */}
      <section className="card">
        <div className="row-between">
          <div>
            <h2 className="section-title">Regra Mensal do Salário</h2>
            <p className="muted" style={{ margin: '0.2rem 0 0' }}>
              Salário de <strong className="num">{formatKz(config.monthlySalaryKz)}</strong> dividido
              no dia do pagamento:
            </p>
          </div>
          <span className="badge badge-blue num">
            Poupança: {formatPct((config.monthlySavingsKz / Math.max(1, config.monthlySalaryKz)) * 100, 0)}
          </span>
        </div>
        <div className="split-grid" style={{ marginBlockStart: '0.65rem' }}>
          <div className="split-cell">
            <span>Custo de Vida (Teto)</span>
            <strong className="num">
              {formatKz(Math.max(0, config.monthlySalaryKz - config.monthlySavingsKz))}
            </strong>
          </div>
          <div className="split-cell">
            <span>Aporte Obrigatório (Dia 1)</span>
            <strong className="num" style={{ color: 'var(--brand)' }}>
              {formatKz(config.monthlySavingsKz)}
            </strong>
          </div>
        </div>
      </section>
    </div>
  );
}

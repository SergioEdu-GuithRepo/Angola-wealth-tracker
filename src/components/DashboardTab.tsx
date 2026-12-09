import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Briefcase,
  ChevronRight,
  Download,
  Globe,
  Landmark,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  formatKz,
  formatKzCompact,
  formatPct,
  formatUsd,
  LEDGER_CATEGORY_LABELS,
} from '../domain/format';
import type { AppState, LedgerCategory, PortfolioSummary, SimulationResult } from '../domain/types';

interface DashboardTabProps {
  state: AppState;
  summary: PortfolioSummary;
  simulation: SimulationResult;
  onQuickAdd: () => void;
  onOpenSettings: () => void;
  onExportExcel: () => void;
  onGoToTab: (tab: 'businesses' | 'portfolio' | 'simulator' | 'ledger') => void;
}

function txInitials(category: LedgerCategory): { text: string; tone: string } {
  switch (category) {
    case 'salario_aporte':
      return { text: 'SL', tone: 'tx-avatar-teal' };
    case 'frota_receita':
      return { text: 'FR', tone: 'tx-avatar-lime' };
    case 'negocio_receita':
      return { text: 'NG', tone: 'tx-avatar-dark' };
    case 'manutencao_frota':
      return { text: 'MN', tone: 'tx-avatar-danger' };
    case 'remessa_usd':
      return { text: 'US', tone: 'tx-avatar-dark' };
    default:
      return { text: 'BD', tone: 'tx-avatar-teal' };
  }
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
  const emergencyDone = summary.emergencyProgressPct >= 100;

  // Radial gauge metrics (Phase 1 Emergency -> then 2M Goal)
  const ringPct = emergencyDone
    ? Math.min(100, (summary.totalMonthlyOutsideSalaryRealKz / targetMin) * 100)
    : summary.emergencyProgressPct;
  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.max(0.03, ringPct / 100));

  const recentLedger = state.ledger.slice(0, 4);

  // Key roadmap milestones strip
  const car1Month = simulation.milestones.find((m) => m.label === 'Compra Carro #1')?.month ?? 17;
  const car3Month = simulation.milestones.find((m) => m.label === 'Compra Carro #3')?.month ?? 35;
  const car6Month = simulation.milestones.find((m) => m.label === 'Compra Carro #6')?.month ?? 53;
  const activeCarsCount = state.businesses.filter(
    (b) => b.kind === 'frota_carro' && b.status === 'ativo',
  ).length;

  const stripSteps = [
    { top: 'Res.', bottom: 'M4', active: !emergencyDone },
    { top: '1º C', bottom: `M${car1Month}`, active: emergencyDone && activeCarsCount === 0 },
    { top: '3º C', bottom: `M${car3Month}`, active: activeCarsCount >= 1 && activeCarsCount < 3 },
    { top: '6º C', bottom: `M${car6Month}`, active: activeCarsCount >= 3 && activeCarsCount < 6 },
    { top: 'USD', bottom: 'A7', active: activeCarsCount >= 6 && summary.totalUsdValueUsd < 100_000 },
    { top: '2M+', bottom: 'A10', active: summary.totalUsdValueUsd >= 100_000 },
  ];

  return (
    <div className="stack">
      {/* Centered Hero Balance (Neo-Fintech Image 1 Style) */}
      <section className="balance-hero" aria-label="Saldo patrimonial total">
        <button type="button" className="account-chip" onClick={onOpenSettings}>
          <span className="mini-card-glyph" aria-hidden="true" />
          <span>3 Motores · Kz &amp; USD</span>
          <ChevronRight size={14} aria-hidden="true" />
        </button>

        <div className="balance-caption">Património Total</div>
        <div className="balance-figure num">{formatKz(summary.totalNetWorthKz)}</div>

        <button type="button" className="savings-pill" onClick={() => onGoToTab('simulator')}>
          <Sparkles size={13} aria-hidden="true" />
          <span className="num">
            Aporte {formatKzCompact(config.monthlySavingsKz)}/mês · ≈{' '}
            {formatUsd(summary.totalNetWorthKz / config.fxUsdKz)}
          </span>
          <ChevronRight size={13} aria-hidden="true" />
        </button>

        {/* 4 Quick Action Pills */}
        <div className="quick-actions-row">
          <button type="button" className="quick-action-item" onClick={onQuickAdd}>
            <span className="quick-action-pill is-lime">
              <ArrowUpRight size={20} aria-hidden="true" />
            </span>
            <span className="quick-action-label">Lançar</span>
          </button>

          <button
            type="button"
            className="quick-action-item"
            onClick={() => onGoToTab('businesses')}
          >
            <span className="quick-action-pill">
              <ArrowDownLeft size={20} aria-hidden="true" />
            </span>
            <span className="quick-action-label">Negócios</span>
          </button>

          <button
            type="button"
            className="quick-action-item"
            onClick={() => onGoToTab('portfolio')}
          >
            <span className="quick-action-pill">
              <ArrowLeftRight size={19} aria-hidden="true" />
            </span>
            <span className="quick-action-label">USD/Kz</span>
          </button>

          <button type="button" className="quick-action-item" onClick={onExportExcel}>
            <span className="quick-action-pill">
              <Download size={19} aria-hidden="true" />
            </span>
            <span className="quick-action-label">Excel</span>
          </button>
        </div>
      </section>

      {/* Lime Progress Card with Circular Radial Ring (Image 2 Style) */}
      <section className="lime-progress-card" aria-label="Progresso da meta atual">
        <div>
          <div className="lime-banner-kicker">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>{emergencyDone ? 'Rumo à Liberdade Financeira' : 'Fase 1 · Reserva de Emergência'}</span>
          </div>
          <h2 className="lime-banner-title">
            {emergencyDone ? 'Progresso para 2M–3M Kz/mês' : 'Construir Base de 3M Kz'}
          </h2>
          <div className="lime-banner-sub num">
            {emergencyDone
              ? `Atual: ${formatKzCompact(summary.totalMonthlyOutsideSalaryRealKz)}/mês fora do salário`
              : `${formatKzCompact(summary.emergencyBalanceKz)} de ${formatKzCompact(config.emergencyTargetKz)} · Faltam ${formatKzCompact(Math.max(0, config.emergencyTargetKz - summary.emergencyBalanceKz))}`}
          </div>
        </div>

        <div className="ring-wrap" aria-hidden="true">
          <svg width="86" height="86" viewBox="0 0 86 86">
            <circle
              cx="43"
              cy="43"
              r={ringRadius}
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="9"
            />
            <circle
              cx="43"
              cy="43"
              r={ringRadius}
              fill="none"
              stroke="#65a30d"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 43 43)"
            />
          </svg>
          <div className="ring-center">
            <strong className="num">{Math.round(ringPct)}%</strong>
            <span>{emergencyDone ? 'meta' : 'base'}</span>
          </div>
        </div>
      </section>

      {/* Critical Alerts (Estate Tax / SWIFT) */}
      {summary.usEstateTaxWarning && (
        <div className="alert alert-danger" role="alert">
          <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Alerta US Estate Tax:</strong>{' '}
            <span className="num">{formatUsd(summary.usSitusExposureUsd)}</span> em ativos US-situs
            (&gt; US$ 60k). Migre para ETFs Irlandeses (UCITS).
          </div>
        </div>
      )}

      {/* 2x2 Pastel-Icon Metric Cards (Image 2 Style) */}
      <section className="grid-2" aria-label="Resumo dos 3 motores">
        <article className="metric-card" onClick={() => onGoToTab('businesses')} style={{ cursor: 'pointer' }}>
          <div className="metric-card-top">
            <span className="metric-title">Motor 1<br />Negócios</span>
            <span className="pastel-icon pastel-orange" aria-hidden="true">
              <Briefcase size={17} />
            </span>
          </div>
          <div>
            <div className="metric-big num">{formatKzCompact(summary.monthlyActiveBusinessNetKz)}</div>
            <div className="metric-unit">lucro/mês · {state.businesses.filter((b) => b.status === 'ativo').length} ativos</div>
          </div>
        </article>

        <article className="metric-card" onClick={() => onGoToTab('portfolio')} style={{ cursor: 'pointer' }}>
          <div className="metric-card-top">
            <span className="metric-title">Motor 2<br />BODIVA Kz</span>
            <span className="pastel-icon pastel-lime" aria-hidden="true">
              <Landmark size={17} />
            </span>
          </div>
          <div>
            <div className="metric-big num">{formatKzCompact(summary.totalBodivaKz)}</div>
            <div className="metric-unit">juro ~{formatKzCompact(summary.monthlyBodivaIncomeNominalKz)}/mês</div>
          </div>
        </article>

        <article className="metric-card" onClick={() => onGoToTab('portfolio')} style={{ cursor: 'pointer' }}>
          <div className="metric-card-top">
            <span className="metric-title">Motor 3<br />Cofre USD</span>
            <span className="pastel-icon pastel-blue" aria-hidden="true">
              <Globe size={17} />
            </span>
          </div>
          <div>
            <div className="metric-big num">{formatUsd(summary.totalUsdValueUsd)}</div>
            <div className="metric-unit">≈ {formatKzCompact(summary.totalUsdValueKz)}</div>
          </div>
        </article>

        <article className="metric-card" onClick={() => onGoToTab('simulator')} style={{ cursor: 'pointer' }}>
          <div className="metric-card-top">
            <span className="metric-title">Só Dividendos<br />&amp; Juros</span>
            <span className="pastel-icon pastel-purple" aria-hidden="true">
              <Wallet size={17} />
            </span>
          </div>
          <div>
            <div className="metric-big num">{formatKzCompact(summary.totalMonthlyPassiveMixedKz)}</div>
            <div className="metric-unit">
              mês ({formatPct((summary.totalMonthlyPassiveMixedKz / targetMin) * 100, 1)} da meta)
            </div>
          </div>
        </article>
      </section>

      {/* Horizontal Milestone Strip (Image 2 Calendar-Pill Style) */}
      <section className="card" aria-label="Linha do tempo do plano">
        <div className="section-head">
          <h2 className="section-title">Jornada dos 10 Anos</h2>
          <button type="button" className="link-action" onClick={() => onGoToTab('simulator')}>
            Simular <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
        <div className="strip-row">
          {stripSteps.map((step) => (
            <div key={step.top} className={`strip-pill ${step.active ? 'is-active' : ''}`}>
              <span>{step.top}</span>
              <strong className="num">{step.bottom}</strong>
            </div>
          ))}
        </div>
      </section>

      {/* Transaction History Preview (Image 1 Style) */}
      <section className="card" aria-label="Últimos lançamentos">
        <div className="section-head">
          <h2 className="section-title">Últimos Lançamentos</h2>
          <button type="button" className="link-action" onClick={() => onGoToTab('ledger')}>
            Ver todos <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>

        {recentLedger.length === 0 ? (
          <p className="muted">Nenhum lançamento ainda. Toque no botão verde central para registar.</p>
        ) : (
          <div>
            {recentLedger.map((tx) => {
              const isOut = tx.category === 'manutencao_frota';
              const av = txInitials(tx.category);
              return (
                <div key={tx.id} className="tx-row">
                  <div className="tx-left">
                    <div className={`tx-avatar ${av.tone}`} aria-hidden="true">
                      {av.text}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="tx-title">{tx.note}</div>
                      <div className="tx-sub num">{tx.date}</div>
                    </div>
                  </div>
                  <div className="tx-right">
                    <span className={`tx-amount num ${isOut ? 'tx-amount-out' : 'tx-amount-in'}`}>
                      {isOut ? '-' : '+'}
                      {formatKzCompact(tx.amountKz)}
                    </span>
                    <span className="tx-sub">
                      {LEDGER_CATEGORY_LABELS[tx.category].split(' ')[0]}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

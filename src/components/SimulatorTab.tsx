import { useState } from 'react';
import { Briefcase, Car, Globe, Landmark, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { formatKzCompact, formatPct, formatUsd } from '../domain/format';
import type { SimulationResult, SimulatorParams } from '../domain/types';

interface SimulatorTabProps {
  params: SimulatorParams;
  fxUsdKz: number;
  simulation: SimulationResult;
  onChangeParams: (next: SimulatorParams) => void;
  onResetDefaults: () => void;
}

export function SimulatorTab({
  params,
  fxUsdKz,
  simulation,
  onChangeParams,
  onResetDefaults,
}: SimulatorTabProps) {
  const [chartMode, setChartMode] = useState<'total' | 'passive'>('total');
  const [showSliders, setShowSliders] = useState(true);

  const update = <K extends keyof SimulatorParams>(key: K, val: SimulatorParams[K]) => {
    onChangeParams({ ...params, [key]: val });
  };

  const year10 = simulation.points.find((p) => p.year === 10) ?? simulation.points.at(-1);
  const yearEnd = simulation.points.at(-1);

  // Pick 7 evenly spaced bars (or years 1, 3, 5, 7, 9, 10, 12) for clean mobile striped bar chart (Image 2 Right!)
  const selectedYears = [1, 3, 5, 7, 9, 10, 12];
  const barPoints = simulation.points.filter((p) => selectedYears.includes(p.year));
  const values = barPoints.map((p) =>
    chartMode === 'total' ? p.totalOutsideSalaryRealKz : p.exitSalePassiveMixedMonthlyKz,
  );
  const maxBar = Math.max(2_500_000, ...values);

  const W = 420;
  const H = 205;
  const topPad = 24;
  const bottomPad = 28;
  const trackH = H - topPad - bottomPad;
  const barW = 24;

  return (
    <div className="stack">
      {/* Statistic Card with Striped Track + Lime Bars (Image 2 Right Style!) */}
      <section className="card" aria-label="Estatísticas projetadas do plano">
        <div className="row-between" style={{ alignItems: 'flex-start', marginBlockEnd: '0.6rem' }}>
          <div>
            <div className="muted" style={{ fontWeight: 700 }}>
              {chartMode === 'total'
                ? 'Renda Fora do Salário (Ano 10)'
                : '100% Passivo Vendendo Frota (Ano 12)'}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginBlockStart: '0.15rem' }}>
              <span className="num" style={{ fontSize: '1.85rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
                {chartMode === 'total'
                  ? formatKzCompact(year10?.totalOutsideSalaryRealKz ?? 0)
                  : formatKzCompact(yearEnd?.exitSalePassiveMixedMonthlyKz ?? 0)}
              </span>
              <span className="muted">/mês</span>
            </div>
          </div>

          <div style={{ textAlign: 'end' }}>
            <span className="badge badge-lime">Meta: 2M–3M Kz</span>
            <div className="muted num" style={{ marginBlockStart: '0.25rem', fontSize: '0.74rem' }}>
              {simulation.firstMonthReach2MTotal
                ? `Bate 2M no Ano ${(simulation.firstMonthReach2MTotal / 12).toFixed(1).replace('.', ',')}`
                : '> 12 anos'}
            </div>
          </div>
        </div>

        {/* Mode Toggle Pills */}
        <div className="pill-tabs" style={{ marginBlockEnd: '0.75rem' }}>
          <button
            type="button"
            className="pill-tab"
            aria-pressed={chartMode === 'total'}
            onClick={() => setChartMode('total')}
          >
            Frota + Dividendos
          </button>
          <button
            type="button"
            className="pill-tab"
            aria-pressed={chartMode === 'passive'}
            onClick={() => setChartMode('passive')}
          >
            Só Dividendos (100% Passivo)
          </button>
        </div>

        {/* Striped Diagonal Track Lime Bar Chart */}
        <div className="chart-box">
          <svg
            className="chart-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Gráfico de barras de evolução da renda mensal do Ano 1 ao Ano 12"
          >
            <defs>
              <pattern
                id="diag-stripes"
                width="6"
                height="6"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeOpacity="0.12" strokeWidth="3" />
              </pattern>
              <linearGradient id="lime-bar-peak" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#84cc16" />
                <stop offset="100%" stopColor="#c8f560" />
              </linearGradient>
              <linearGradient id="lime-bar-soft" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#c8f560" />
                <stop offset="100%" stopColor="#e4faa8" />
              </linearGradient>
            </defs>

            {barPoints.map((p, i) => {
              const val = values[i];
              const ratio = Math.min(1, val / maxBar);
              const fillH = Math.max(10, ratio * trackH);
              const step = W / barPoints.length;
              const cx = step * i + step / 2;
              const x = cx - barW / 2;
              const yFill = topPad + (trackH - fillH);
              const hitGoal = val >= 2_000_000;

              return (
                <g key={p.year}>
                  {/* Background diagonal striped track */}
                  <rect
                    x={x}
                    y={topPad}
                    width={barW}
                    height={trackH}
                    rx={barW / 2}
                    fill="url(#diag-stripes)"
                  />
                  {/* Lime filled bar */}
                  <rect
                    x={x}
                    y={yFill}
                    width={barW}
                    height={fillH}
                    rx={barW / 2}
                    fill={hitGoal ? 'url(#lime-bar-peak)' : 'url(#lime-bar-soft)'}
                  />
                  {/* Top label */}
                  <text
                    x={cx}
                    y={yFill - 6}
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="10"
                    fontWeight={hitGoal ? '800' : '600'}
                    opacity={hitGoal ? '1' : '0.72'}
                  >
                    {val >= 1_000_000
                      ? `${(val / 1_000_000).toFixed(1).replace('.', ',')}M`
                      : `${Math.round(val / 1_000)}k`}
                  </text>
                  {/* Year label */}
                  <text
                    x={cx}
                    y={H - 8}
                    textAnchor="middle"
                    fill="currentColor"
                    fontSize="11"
                    fontWeight={hitGoal ? '800' : '600'}
                    opacity={hitGoal ? '1' : '0.62'}
                  >
                    A{p.year}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* 2x2 Mini Stat Cards (Image 2 Right Bottom Style) */}
      {year10 && yearEnd && (
        <section className="grid-2" aria-label="Indicadores chave da simulação">
          <div className="metric-card">
            <div className="metric-card-top">
              <span className="metric-title">Frota Alvo</span>
              <span className="pastel-icon pastel-orange" aria-hidden="true">
                <Car size={16} />
              </span>
            </div>
            <div>
              <div className="metric-big num">{year10.cars} carros</div>
              <div className="metric-unit num">
                {formatKzCompact(year10.monthlyFleetNetKz)}/mês líq.
              </div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-top">
              <span className="metric-title">Cofre USD (A10)</span>
              <span className="pastel-icon pastel-blue" aria-hidden="true">
                <Globe size={16} />
              </span>
            </div>
            <div>
              <div className="metric-big num">{formatUsd(year10.usdPortfolioUsd)}</div>
              <div className="metric-unit num">≈ {formatKzCompact(year10.usdPortfolioKz)}</div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-top">
              <span className="metric-title">BODIVA (A10)</span>
              <span className="pastel-icon pastel-lime" aria-hidden="true">
                <Landmark size={16} />
              </span>
            </div>
            <div>
              <div className="metric-big num">{formatKzCompact(year10.bodivaKz)}</div>
              <div className="metric-unit num">Fin. Total: {formatKzCompact(year10.totalFinancialKz)}</div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-top">
              <span className="metric-title">100% Passivo (A12)</span>
              <span className="pastel-icon pastel-purple" aria-hidden="true">
                <Briefcase size={16} />
              </span>
            </div>
            <div>
              <div className="metric-big num">
                {formatKzCompact(yearEnd.exitSalePassiveMixedMonthlyKz)}
              </div>
              <div className="metric-unit num">
                ({formatKzCompact(yearEnd.exitSalePassiveRealMonthlyKz)} 100% USD)
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Sliders */}
      <section className="card" aria-labelledby="sim-controls-title">
        <div className="section-head">
          <h2 id="sim-controls-title" className="section-title">
            <SlidersHorizontal size={15} aria-hidden="true" /> Ajustar Parâmetros
          </h2>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onResetDefaults}>
              <RotateCcw size={13} aria-hidden="true" />
              750k
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setShowSliders((v) => !v)}
              aria-expanded={showSliders}
            >
              {showSliders ? 'Ocultar' : 'Editar'}
            </button>
          </div>
        </div>

        {showSliders && (
          <div className="grid-2-responsive">
            <div className="field">
              <div className="range-row">
                <label htmlFor="s-save">Aporte Salário / mês</label>
                <strong className="num">{formatKzCompact(params.monthlySavingsKz)}</strong>
              </div>
              <input
                id="s-save"
                type="range"
                min={200_000}
                max={1_500_000}
                step={50_000}
                value={params.monthlySavingsKz}
                onChange={(e) => update('monthlySavingsKz', Number(e.target.value))}
              />
            </div>

            <div className="field">
              <div className="range-row">
                <label htmlFor="s-cars">Meta de Carros</label>
                <strong className="num">{params.targetCars} carros</strong>
              </div>
              <input
                id="s-cars"
                type="range"
                min={0}
                max={10}
                step={1}
                value={params.targetCars}
                onChange={(e) => update('targetCars', Number(e.target.value))}
              />
            </div>

            <div className="field">
              <div className="range-row">
                <label htmlFor="s-car-net">Lucro Líq. / Carro</label>
                <strong className="num">{formatKzCompact(params.carNetMonthlyKz)}/mês</strong>
              </div>
              <input
                id="s-car-net"
                type="range"
                min={150_000}
                max={350_000}
                step={10_000}
                value={params.carNetMonthlyKz}
                onChange={(e) => update('carNetMonthlyKz', Number(e.target.value))}
              />
            </div>

            <div className="field">
              <div className="range-row">
                <label htmlFor="s-extra">Outros Negócios (Comércio/Imóv./Serv.)</label>
                <strong className="num">+{formatKzCompact(params.extraBusinessesNetMonthlyKz)}/mês</strong>
              </div>
              <input
                id="s-extra"
                type="range"
                min={0}
                max={1_500_000}
                step={50_000}
                value={params.extraBusinessesNetMonthlyKz}
                onChange={(e) => update('extraBusinessesNetMonthlyKz', Number(e.target.value))}
              />
            </div>

            <div className="field">
              <div className="range-row">
                <label htmlFor="s-usd">Split Dólar vs. BODIVA</label>
                <strong className="num">
                  {params.usdSplitPct}% USD / {100 - params.usdSplitPct}% Kz
                </strong>
              </div>
              <input
                id="s-usd"
                type="range"
                min={20}
                max={90}
                step={5}
                value={params.usdSplitPct}
                onChange={(e) => update('usdSplitPct', Number(e.target.value))}
              />
            </div>

            <div className="field">
              <div className="range-row">
                <label htmlFor="s-growth">Aumento Anual do Aporte</label>
                <strong className="num">+{formatPct(params.annualSalaryGrowthPct, 0)}/ano</strong>
              </div>
              <input
                id="s-growth"
                type="range"
                min={0}
                max={15}
                step={1}
                value={params.annualSalaryGrowthPct}
                onChange={(e) => update('annualSalaryGrowthPct', Number(e.target.value))}
              />
            </div>
          </div>
        )}
      </section>

      {/* Milestones Badges */}
      {simulation.milestones.length > 0 && (
        <section className="card">
          <h3 className="section-title" style={{ marginBlockEnd: '0.6rem' }}>
            Datas de Compra à Vista
          </h3>
          <div className="pill-tabs" style={{ flexWrap: 'wrap' }}>
            {simulation.milestones.map((ms) => (
              <span key={`${ms.month}-${ms.label}`} className="badge badge-lime num">
                Mês {ms.month}: {ms.label}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Responsive Year-by-Year Table */}
      <section className="card" style={{ padding: '0.7rem' }}>
        <div
          className="table-wrapper"
          tabIndex={0}
          role="region"
          aria-labelledby="sim-table-caption"
        >
          <table className="data-table stack-mobile">
            <caption id="sim-table-caption">
              Detalhe Ano a Ano (Câmbio {fxUsdKz} Kz/US$)
            </caption>
            <thead>
              <tr>
                <th>Ano</th>
                <th>Carros</th>
                <th>Frota + Neg.</th>
                <th>Cofre USD</th>
                <th>BODIVA Kz</th>
                <th>Só Div/Juros</th>
                <th>Total Fora Salário</th>
              </tr>
            </thead>
            <tbody>
              {simulation.points.map((p) => (
                <tr key={p.year}>
                  <th className="num">Ano {p.year}</th>
                  <td data-label="Carros" className="num">
                    {p.cars}
                  </td>
                  <td data-label="Frota + Neg." className="num">
                    {formatKzCompact(p.monthlyFleetNetKz + p.monthlyExtraBizNetKz)}/mês
                  </td>
                  <td data-label="Cofre USD" className="num">
                    {formatUsd(p.usdPortfolioUsd)}
                  </td>
                  <td data-label="BODIVA Kz" className="num">
                    {formatKzCompact(p.bodivaKz)}
                  </td>
                  <td data-label="Só Div/Juros" className="num">
                    {formatKzCompact(p.passiveRealMonthlyKz)} /{' '}
                    <strong>{formatKzCompact(p.passiveMixedMonthlyKz)}</strong>
                  </td>
                  <td data-label="Total Fora Salário" className="num">
                    <strong style={{ color: 'var(--lime-deep)' }}>
                      {formatKzCompact(p.totalOutsideSalaryRealKz)}
                    </strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

import { RotateCcw } from 'lucide-react';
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
  const update = <K extends keyof SimulatorParams>(key: K, val: SimulatorParams[K]) => {
    onChangeParams({ ...params, [key]: val });
  };

  const year10 = simulation.points.find((p) => p.year === 10) ?? simulation.points.at(-1);
  const yearEnd = simulation.points.at(-1);

  return (
    <div className="stack">
      {/* Controls Card */}
      <section className="card" aria-labelledby="sim-controls-title">
        <div className="card-header">
          <div>
            <h2 id="sim-controls-title" className="section-title">
              Simulador Interativo · 3 Motores (12 Anos)
            </h2>
            <p className="muted" style={{ margin: '0.15rem 0 0' }}>
              Teste combinações de salário, frota, comércio/imóveis/serviços e split Dólar/BODIVA
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={onResetDefaults}>
            <RotateCcw size={14} aria-hidden="true" />
            Padrão 750k
          </button>
        </div>

        <div className="grid-2">
          <div className="field">
            <div className="range-row">
              <label htmlFor="s-save">Aporte do Salário / mês</label>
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
              <label htmlFor="s-cars">Meta de Carros na Frota</label>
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
              <label htmlFor="s-car-net">Lucro Líquido Real / Carro</label>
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
              <label htmlFor="s-extra">Outros Negócios (Comércio/Imóveis/Serviços)</label>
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
            <span className="field-hint">
              Entra a partir do Mês {params.extraBusinessesStartMonth}
            </span>
          </div>

          <div className="field">
            <div className="range-row">
              <label htmlFor="s-usd">Alocação Dólar (IBKR) vs. BODIVA</label>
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
              <label htmlFor="s-growth">Aumento Anual do Aporte Salarial</label>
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
      </section>

      {/* Headline Outcomes */}
      <div className="grid-3">
        <div className="card">
          <div className="kpi-label">Meta 2M Kz/mês (Total)</div>
          <div className="kpi-value num" style={{ color: 'var(--brand)' }}>
            {simulation.firstMonthReach2MTotal
              ? `Ano ${(simulation.firstMonthReach2MTotal / 12).toFixed(1).replace('.', ',')}`
              : '> 12 anos'}
          </div>
          <div className="kpi-sub">
            {simulation.firstMonthReach2MTotal
              ? `Mês ${simulation.firstMonthReach2MTotal} (Frota + Finanças)`
              : 'Aumente aportes ou negócios paralelos'}
          </div>
        </div>

        {year10 && (
          <div className="card">
            <div className="kpi-label">Património Fin. (Ano 10)</div>
            <div className="kpi-value num">{formatKzCompact(year10.totalFinancialKz)}</div>
            <div className="kpi-sub num">
              {formatUsd(year10.usdPortfolioUsd)} USD + {formatKzCompact(year10.bodivaKz)} BODIVA
            </div>
          </div>
        )}

        {yearEnd && (
          <div className="card">
            <div className="kpi-label">100% Passivo (Ano {yearEnd.year})</div>
            <div className="kpi-value num" style={{ color: 'var(--gold)' }}>
              {formatKzCompact(yearEnd.exitSalePassiveMixedMonthlyKz)}/mês
            </div>
            <div className="kpi-sub num">
              Vendendo frota · ({formatKzCompact(yearEnd.exitSalePassiveRealMonthlyKz)} 100% real USD)
            </div>
          </div>
        )}
      </div>

      {/* Milestones */}
      {simulation.milestones.length > 0 && (
        <section className="card" aria-labelledby="milestones-title">
          <h3 id="milestones-title" className="section-title" style={{ marginBlockEnd: '0.6rem' }}>
            Linha do Tempo de Compras à Vista
          </h3>
          <div className="pill-tabs">
            {simulation.milestones.map((ms) => (
              <span key={`${ms.month}-${ms.label}`} className="badge badge-brand num">
                Mês {ms.month}: {ms.label}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Responsive Year-by-Year Table */}
      <section className="card" style={{ padding: '0.75rem' }}>
        <div
          className="table-wrapper"
          tabIndex={0}
          role="region"
          aria-labelledby="sim-table-caption"
        >
          <table className="data-table stack-mobile">
            <caption id="sim-table-caption">
              Projeção Ano a Ano (Valores reais a {fxUsdKz} Kz/US$)
            </caption>
            <thead>
              <tr>
                <th>Ano</th>
                <th>Carros</th>
                <th>Frota + Neg.</th>
                <th>Cofre USD</th>
                <th>BODIVA Kz</th>
                <th>Só Div/Juros (Real / Misto)</th>
                <th>Total Fora Salário</th>
                <th>100% Passivo (Vendendo Frota)</th>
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
                    <strong style={{ color: 'var(--brand)' }}>
                      {formatKzCompact(p.totalOutsideSalaryRealKz)}
                    </strong>{' '}
                    ({formatKzCompact(p.totalOutsideSalaryMixedKz)})
                  </td>
                  <td data-label="100% Passivo" className="num">
                    {formatKzCompact(p.exitSalePassiveRealMonthlyKz)} /{' '}
                    <strong>{formatKzCompact(p.exitSalePassiveMixedMonthlyKz)}</strong>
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

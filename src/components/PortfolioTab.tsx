import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Globe, Landmark, Plus, Send, Trash2 } from 'lucide-react';
import { calculateSwiftEfficiency, US_ESTATE_TAX_THRESHOLD_USD } from '../domain/engine';
import {
  BODIVA_KIND_LABELS,
  formatKz,
  formatKzCompact,
  formatPct,
  formatUsd,
  USD_CATEGORY_LABELS,
} from '../domain/format';
import type {
  BodivaHolding,
  BodivaKind,
  PlanConfig,
  PortfolioSummary,
  UsdAssetCategory,
  UsdHolding,
} from '../domain/types';

interface PortfolioTabProps {
  config: PlanConfig;
  summary: PortfolioSummary;
  bodiva: BodivaHolding[];
  usdHoldings: UsdHolding[];
  onUpdateBodivaBalance: (id: string, balanceKz: number) => void;
  onAddBodiva: (item: Omit<BodivaHolding, 'id'>) => void;
  onDeleteBodiva: (id: string) => void;
  onUpdateUsdShares: (id: string, shares: number, currentPriceUsd: number) => void;
  onAddUsd: (item: Omit<UsdHolding, 'id'>) => void;
  onDeleteUsd: (id: string) => void;
  onUpdateSwiftPool: (poolKz: number) => void;
}

export function PortfolioTab({
  config,
  summary,
  bodiva,
  usdHoldings,
  onUpdateBodivaBalance,
  onAddBodiva,
  onDeleteBodiva,
  onUpdateUsdShares,
  onAddUsd,
  onDeleteUsd,
  onUpdateSwiftPool,
}: PortfolioTabProps) {
  const [section, setSection] = useState<'bodiva' | 'usd'>('bodiva');
  const [showAddBodiva, setShowAddBodiva] = useState(false);
  const [showAddUsd, setShowAddUsd] = useState(false);

  const [bName, setBName] = useState('');
  const [bKind, setBKind] = useState<BodivaKind>('bt');
  const [bInst, setBInst] = useState('BODIVA / BFA');
  const [bBalance, setBBalance] = useState('0');
  const [bYield, setBYield] = useState('17.5');
  const [bTax, setBTax] = useState('10');

  const [uTicker, setUTicker] = useState('VWRA');
  const [uName, setUName] = useState('Vanguard FTSE All-World UCITS (Irlanda)');
  const [uCat, setUCat] = useState<UsdAssetCategory>('etf_irlanda_acum');
  const [uShares, setUShares] = useState('0');
  const [uPrice, setUPrice] = useState('145');
  const [uDiv, setUDiv] = useState('0');

  const swift = calculateSwiftEfficiency(
    config.pendingSwiftPoolKz,
    config.fxUsdKz,
    config.swiftFeeUsd,
    config.swiftBatchTargetUsd,
  );

  const handleCreateBodiva = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName.trim()) return;
    onAddBodiva({
      name: bName.trim(),
      kind: bKind,
      institution: bInst.trim() || 'BODIVA',
      balanceKz: Math.max(0, Number(bBalance) || 0),
      annualYieldPct: Math.max(0, Number(bYield) || 0),
      taxPct: Math.max(0, Number(bTax) || 0),
      isUsdIndexed: bKind === 'ot_tx_usd',
    });
    setBName('');
    setBBalance('0');
    setShowAddBodiva(false);
  };

  const handleCreateUsd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uTicker.trim()) return;
    const isUsSitus = uCat === 'acao_eua_direta';
    const whtPct = uCat === 'etf_irlanda_tbills' ? 0 : isUsSitus ? 30 : 15;
    onAddUsd({
      ticker: uTicker.trim().toUpperCase(),
      name: uName.trim() || uTicker.trim().toUpperCase(),
      category: uCat,
      shares: Math.max(0, Number(uShares) || 0),
      avgPriceUsd: Math.max(0, Number(uPrice) || 0),
      currentPriceUsd: Math.max(0, Number(uPrice) || 0),
      dividendYieldPct: Math.max(0, Number(uDiv) || 0),
      whtPct,
      isUsSitus,
    });
    setUTicker('');
    setUName('');
    setUShares('0');
    setShowAddUsd(false);
  };

  return (
    <div className="stack">
      {/* Pills: Motor 2 BODIVA vs Motor 3 USD */}
      <div className="pill-tabs" role="group" aria-label="Alternar entre BODIVA e Dólar IBKR">
        <button
          type="button"
          className="pill-tab"
          aria-pressed={section === 'bodiva'}
          onClick={() => setSection('bodiva')}
        >
          <Landmark size={14} aria-hidden="true" /> BODIVA Kz ({formatKzCompact(summary.totalBodivaKz)})
        </button>
        <button
          type="button"
          className="pill-tab"
          aria-pressed={section === 'usd'}
          onClick={() => setSection('usd')}
        >
          <Globe size={14} aria-hidden="true" /> Dólar IBKR ({formatUsd(summary.totalUsdValueUsd)})
        </button>
      </div>

      {section === 'bodiva' ? (
        <div className="stack">
          {/* Emergency Fund Card */}
          <section className="card">
            <div className="section-head">
              <div>
                <h2 className="section-title">Reserva de Emergência (Fase 1)</h2>
                <p className="muted" style={{ margin: '0.15rem 0 0' }}>
                  Mantenha em Fundo de Liquidez ou BT 91d antes de comprar veículos
                </p>
              </div>
              <span className="badge badge-lime num">
                {formatPct(summary.emergencyProgressPct, 0)}
              </span>
            </div>
            <div className="progress-track" style={{ marginBlockEnd: '0.45rem' }}>
              <div
                className="progress-fill"
                style={{ width: `${Math.max(3, summary.emergencyProgressPct)}%` }}
              />
            </div>
            <div className="row-between muted num">
              <span>Atual: {formatKz(summary.emergencyBalanceKz)}</span>
              <span>Meta: {formatKz(config.emergencyTargetKz)}</span>
            </div>
          </section>

          {/* BODIVA Holdings */}
          <section className="card">
            <div className="section-head">
              <div>
                <h2 className="section-title">Títulos &amp; Fundos (Angola)</h2>
                <p className="muted" style={{ margin: '0.15rem 0 0' }}>
                  Juro líq.: <strong className="num">{formatKzCompact(summary.monthlyBodivaIncomeNominalKz)}/mês</strong>{' '}
                  nom. · <strong className="num">{formatKzCompact(summary.monthlyBodivaIncomeRealKz)}/mês</strong> real
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddBodiva((v) => !v)}
              >
                <Plus size={15} aria-hidden="true" />
                {showAddBodiva ? 'Fechar' : 'Novo'}
              </button>
            </div>

            {showAddBodiva && (
              <form className="form-stack" onSubmit={handleCreateBodiva} style={{ marginBlockEnd: '1rem' }}>
                <div className="grid-2-responsive">
                  <div className="field">
                    <label htmlFor="b-name">Nome do Título / Fundo *</label>
                    <input
                      id="b-name"
                      type="text"
                      required
                      placeholder="Ex.: OT-TX 2029 ou Fundo BFA Liquidez"
                      value={bName}
                      onChange={(e) => setBName(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="b-kind">Tipo</label>
                    <select
                      id="b-kind"
                      value={bKind}
                      onChange={(e) => {
                        const k = e.target.value as BodivaKind;
                        setBKind(k);
                        setBYield(k === 'ot_tx_usd' ? '7.0' : k === 'ot_nr' ? '18.5' : '16.0');
                      }}
                    >
                      {(Object.keys(BODIVA_KIND_LABELS) as BodivaKind[]).map((k) => (
                        <option key={k} value={k}>
                          {BODIVA_KIND_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid-3">
                  <div className="field">
                    <label htmlFor="b-inst">Banco / SGOIC</label>
                    <input
                      id="b-inst"
                      type="text"
                      value={bInst}
                      onChange={(e) => setBInst(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="b-bal">Saldo (Kz)</label>
                    <input
                      id="b-bal"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={50000}
                      value={bBalance}
                      onChange={(e) => setBBalance(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="b-yield">Taxa (% a.a.)</label>
                    <input
                      id="b-yield"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={0.5}
                      value={bYield}
                      onChange={(e) => setBYield(e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="b-tax">Imposto IAC (%)</label>
                  <input
                    id="b-tax"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={30}
                    value={bTax}
                    onChange={(e) => setBTax(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-lg">
                  Adicionar à BODIVA
                </button>
              </form>
            )}

            <div className="stack" style={{ gap: '0.7rem' }}>
              {bodiva.map((h) => {
                const netMonthlyNom =
                  (h.balanceKz * (h.annualYieldPct / 100) * (1 - h.taxPct / 100)) / 12;
                return (
                  <div key={h.id} className="card-flat" style={{ padding: '0.85rem' }}>
                    <div className="row-between" style={{ alignItems: 'flex-start' }}>
                      <div>
                        <span
                          className={`badge ${h.isUsdIndexed ? 'badge-blue' : h.kind === 'fundo_frota' ? 'badge-orange' : 'badge-lime'}`}
                        >
                          {BODIVA_KIND_LABELS[h.kind]}
                        </span>
                        <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBlockStart: '0.35rem' }}>
                          {h.name}
                        </h3>
                        <span className="muted" style={{ fontSize: '0.76rem' }}>
                          {h.institution} · {formatPct(h.annualYieldPct)} a.a. (IAC {h.taxPct}%)
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        aria-label={`Remover ${h.name}`}
                        onClick={() => onDeleteBodiva(h.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid-2-responsive" style={{ marginBlockStart: '0.65rem', alignItems: 'end' }}>
                      <div className="field">
                        <label htmlFor={`bal-${h.id}`}>Saldo Atual (Kz)</label>
                        <input
                          id={`bal-${h.id}`}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          step={50000}
                          value={h.balanceKz}
                          onChange={(e) =>
                            onUpdateBodivaBalance(h.id, Math.max(0, Number(e.target.value) || 0))
                          }
                        />
                      </div>
                      <div
                        className="card-flat"
                        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
                      >
                        <div className="muted" style={{ fontSize: '0.72rem' }}>
                          Rendimento Mensal Est.
                        </div>
                        <strong className="num" style={{ color: 'var(--lime-deep)' }}>
                          {formatKz(netMonthlyNom)}/mês
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        <div className="stack">
          {/* SWIFT Batch Calculator */}
          <section className="card">
            <div className="section-head">
              <div>
                <h2 className="section-title">Lote SWIFT → Interactive Brokers</h2>
                <p className="muted" style={{ margin: '0.15rem 0 0' }}>
                  Acumule até <strong>{formatUsd(config.swiftBatchTargetUsd)}</strong> antes de
                  enviar (nunca via AirTM/RedotPay)
                </p>
              </div>
              <span className="pastel-icon pastel-blue" aria-hidden="true">
                <Send size={17} />
              </span>
            </div>

            <div className="grid-2-responsive" style={{ marginBlockEnd: '0.7rem' }}>
              <div className="field">
                <label htmlFor="swift-pool">Acumulado em Kz p/ próximo SWIFT</label>
                <input
                  id="swift-pool"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={100000}
                  value={config.pendingSwiftPoolKz}
                  onChange={(e) => onUpdateSwiftPool(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div className="card-flat">
                <div className="muted" style={{ fontSize: '0.72rem' }}>
                  Lote USD / Taxa ({formatUsd(config.swiftFeeUsd)})
                </div>
                <strong className="num">
                  {formatUsd(swift.poolUsd, 0)} ·{' '}
                  <span style={{ color: swift.readyToSend ? 'var(--lime-deep)' : 'var(--orange)' }}>
                    {swift.poolUsd > 0 ? formatPct(swift.effectiveFeePct) : '—'}
                  </span>
                </strong>
                <div className="muted" style={{ fontSize: '0.72rem' }}>
                  {swift.readyToSend
                    ? 'Pronto para envio SWIFT (<1,5%)!'
                    : `Faltam ${formatUsd(Math.max(0, config.swiftBatchTargetUsd - swift.poolUsd), 0)}`}
                </div>
              </div>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill progress-fill-blue"
                style={{ width: `${Math.max(3, swift.progressPct)}%` }}
              />
            </div>
          </section>

          {/* Estate Tax Shield Alert */}
          <div className={`alert ${summary.usEstateTaxWarning ? 'alert-danger' : 'alert-success'}`}>
            {summary.usEstateTaxWarning ? (
              <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            ) : (
              <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            )}
            <div>
              <strong>Escudo Sucessório (US Estate Tax · US$ 60k):</strong> exposição US-situs ={' '}
              <strong className="num">{formatUsd(summary.usSitusExposureUsd)}</strong> /{' '}
              <span className="num">{formatUsd(US_ESTATE_TAX_THRESHOLD_USD)}</span>. ETFs
              Irlandeses (<code>CSPX</code>, <code>VWRA</code>, <code>IB01</code>) são 100% isentos
              e reduzem o IR americano para 15% (ou 0% em T-Bills).
            </div>
          </div>

          {/* USD Holdings */}
          <section className="card">
            <div className="section-head">
              <div>
                <h2 className="section-title">Carteira em Dólar (IBKR)</h2>
                <p className="muted" style={{ margin: '0.15rem 0 0' }}>
                  <strong className="num">{formatUsd(summary.totalUsdValueUsd, 2)}</strong> (≈{' '}
                  <span className="num">{formatKzCompact(summary.totalUsdValueKz)}</span>)
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddUsd((v) => !v)}
              >
                <Plus size={15} aria-hidden="true" />
                {showAddUsd ? 'Fechar' : 'Novo'}
              </button>
            </div>

            {showAddUsd && (
              <form className="form-stack" onSubmit={handleCreateUsd} style={{ marginBlockEnd: '1rem' }}>
                <div className="grid-2-responsive">
                  <div className="field">
                    <label htmlFor="u-ticker">Ticker *</label>
                    <input
                      id="u-ticker"
                      type="text"
                      required
                      autoCorrect="off"
                      autoCapitalize="characters"
                      value={uTicker}
                      onChange={(e) => setUTicker(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="u-cat">Domicílio / Tipo</label>
                    <select
                      id="u-cat"
                      value={uCat}
                      onChange={(e) => setUCat(e.target.value as UsdAssetCategory)}
                    >
                      {(Object.keys(USD_CATEGORY_LABELS) as UsdAssetCategory[]).map((k) => (
                        <option key={k} value={k}>
                          {USD_CATEGORY_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="u-name">Nome do ETF / Ação</label>
                  <input
                    id="u-name"
                    type="text"
                    value={uName}
                    onChange={(e) => setUName(e.target.value)}
                  />
                </div>

                <div className="grid-3">
                  <div className="field">
                    <label htmlFor="u-shares">Cotas</label>
                    <input
                      id="u-shares"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={0.01}
                      value={uShares}
                      onChange={(e) => setUShares(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="u-price">Preço (US$)</label>
                    <input
                      id="u-price"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={0.5}
                      value={uPrice}
                      onChange={(e) => setUPrice(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="u-div">DY (%)</label>
                    <input
                      id="u-div"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={0.1}
                      value={uDiv}
                      onChange={(e) => setUDiv(e.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-lg">
                  Adicionar à IBKR
                </button>
              </form>
            )}

            <div className="stack" style={{ gap: '0.7rem' }}>
              {usdHoldings.map((h) => {
                const valUsd = h.shares * h.currentPriceUsd;
                return (
                  <div key={h.id} className="card-flat" style={{ padding: '0.85rem' }}>
                    <div className="row-between" style={{ alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <span className="badge badge-blue">{h.ticker}</span>
                          <span className={`badge ${h.isUsSitus ? 'badge-danger' : 'badge-lime'}`}>
                            {h.isUsSitus ? 'US-Situs (30% IR)' : `Irlanda (${h.whtPct}% IR)`}
                          </span>
                        </div>
                        <h3 style={{ fontSize: '0.9rem', fontWeight: 800, marginBlockStart: '0.35rem' }}>
                          {h.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        aria-label={`Remover ${h.ticker}`}
                        onClick={() => onDeleteUsd(h.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid-3" style={{ marginBlockStart: '0.6rem', alignItems: 'end' }}>
                      <div className="field">
                        <label htmlFor={`sh-${h.id}`}>Cotas</label>
                        <input
                          id={`sh-${h.id}`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step={0.1}
                          value={h.shares}
                          onChange={(e) =>
                            onUpdateUsdShares(
                              h.id,
                              Math.max(0, Number(e.target.value) || 0),
                              h.currentPriceUsd,
                            )
                          }
                        />
                      </div>
                      <div className="field">
                        <label htmlFor={`pr-${h.id}`}>Preço (US$)</label>
                        <input
                          id={`pr-${h.id}`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step={1}
                          value={h.currentPriceUsd}
                          onChange={(e) =>
                            onUpdateUsdShares(
                              h.id,
                              h.shares,
                              Math.max(0, Number(e.target.value) || 0),
                            )
                          }
                        />
                      </div>
                      <div
                        className="card-flat"
                        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
                      >
                        <div className="muted" style={{ fontSize: '0.72rem' }}>
                          Total
                        </div>
                        <strong className="num">{formatUsd(valUsd, 0)}</strong>
                        <div className="muted num" style={{ fontSize: '0.7rem' }}>
                          ≈ {formatKzCompact(valUsd * config.fxUsdKz)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

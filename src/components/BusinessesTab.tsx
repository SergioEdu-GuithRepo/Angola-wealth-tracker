import { useState } from 'react';
import {
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  Package,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';
import { calculateBusinessBreakdown, calculateFleetWeeklySplit } from '../domain/engine';
import { BUSINESS_KIND_LABELS, formatKz, formatKzCompact, formatPct } from '../domain/format';
import type { BusinessItem, BusinessKind } from '../domain/types';

interface BusinessesTabProps {
  businesses: BusinessItem[];
  onAddBusiness: (item: Omit<BusinessItem, 'id'>) => void;
  onToggleStatus: (id: string) => void;
  onDeleteBusiness: (id: string) => void;
}

const PRESETS: Record<
  BusinessKind,
  {
    capital: number;
    gross: number;
    maint: number;
    repl: number;
    other: number;
    hint: string;
  }
> = {
  frota_carro: {
    capital: 10_000_000,
    gross: 500_000,
    maint: 18,
    repl: 20,
    other: 15,
    hint: 'Carro econômico Yango/Heetch. 53% vai para manutenção, seguro/GPS, gestor e reposição.',
  },
  frota_moto: {
    capital: 1_400_000,
    gross: 135_000,
    maint: 20,
    repl: 20,
    other: 5,
    hint: 'Moto entregas/táxi. Alta depreciação (~2 anos); preferir rent-to-own com GPS.',
  },
  comercio_importacao: {
    capital: 3_000_000,
    gross: 1_500_000,
    maint: 65,
    repl: 0,
    other: 10,
    hint: 'Importação China/Dubai/Brasil ou revenda. 65% reposição de stock/frete/alfândega; 10% operação.',
  },
  imovel_quartos: {
    capital: 18_000_000,
    gross: 320_000,
    maint: 10,
    repl: 0,
    other: 8,
    hint: 'Anexos/quartos em Luanda. Não deprecia como carro; 10% manutenção + 8% vacância/impostos.',
  },
  servicos: {
    capital: 250_000,
    gross: 400_000,
    maint: 10,
    repl: 0,
    other: 10,
    hint: 'Consultoria, TI, design, vendas, serviços técnicos (Kz ou remoto em USD). Margem 75%–85%!',
  },
};

export function BusinessesTab({
  businesses,
  onAddBusiness,
  onToggleStatus,
  onDeleteBusiness,
}: BusinessesTabProps) {
  const [weeklyGross, setWeeklyGross] = useState(125_000);
  const [showForm, setShowForm] = useState(false);

  const [kind, setKind] = useState<BusinessKind>('frota_carro');
  const [name, setName] = useState('');
  const [status, setStatus] = useState<'ativo' | 'planeado'>('ativo');
  const [capital, setCapital] = useState(String(PRESETS.frota_carro.capital));
  const [gross, setGross] = useState(String(PRESETS.frota_carro.gross));
  const [maint, setMaint] = useState(String(PRESETS.frota_carro.maint));
  const [repl, setRepl] = useState(String(PRESETS.frota_carro.repl));
  const [other, setOther] = useState(String(PRESETS.frota_carro.other));
  const [notes, setNotes] = useState('');

  const weeklySplit = calculateFleetWeeklySplit(weeklyGross);

  const handleKindChange = (newKind: BusinessKind) => {
    setKind(newKind);
    const p = PRESETS[newKind];
    setCapital(String(p.capital));
    setGross(String(p.gross));
    setMaint(String(p.maint));
    setRepl(String(p.repl));
    setOther(String(p.other));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddBusiness({
      name: name.trim(),
      kind,
      status,
      investedCapitalKz: Math.max(0, Number(capital) || 0),
      grossMonthlyRevenueKz: Math.max(0, Number(gross) || 0),
      maintenanceReservePct: Math.max(0, Number(maint) || 0),
      replacementReservePct: Math.max(0, Number(repl) || 0),
      otherCostsPct: Math.max(0, Number(other) || 0),
      notes: notes.trim(),
    });
    setName('');
    setNotes('');
    setShowForm(false);
  };

  const activeNetTotal = businesses
    .filter((b) => b.status === 'ativo')
    .reduce((sum, b) => sum + calculateBusinessBreakdown(b).netFreeProfitKz, 0);

  const plannedNetTotal = businesses
    .filter((b) => b.status === 'planeado')
    .reduce((sum, b) => sum + calculateBusinessBreakdown(b).netFreeProfitKz, 0);

  return (
    <div className="stack">
      {/* Totals Summary */}
      <section className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">Motor 1 · Negócios em Angola</h2>
            <p className="muted" style={{ margin: '0.15rem 0 0' }}>
              Aceleradores locais de fluxo para alimentar BODIVA e Dólar
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowForm((v) => !v)}
            aria-expanded={showForm}
          >
            <Plus size={15} aria-hidden="true" />
            {showForm ? 'Fechar' : 'Novo'}
          </button>
        </div>

        <div className="grid-2">
          <div className="card-flat">
            <div className="muted" style={{ fontSize: '0.74rem' }}>
              Lucro Líquido Ativo
            </div>
            <strong className="num" style={{ fontSize: '1.1rem', color: 'var(--lime-deep)' }}>
              {formatKzCompact(activeNetTotal)}/mês
            </strong>
          </div>
          <div className="card-flat">
            <div className="muted" style={{ fontSize: '0.74rem' }}>
              Pipeline Planeado
            </div>
            <strong className="num" style={{ fontSize: '1.1rem' }}>
              {formatKzCompact(plannedNetTotal)}/mês
            </strong>
          </div>
        </div>
      </section>

      {/* Add Business Form */}
      {showForm && (
        <section className="card" aria-labelledby="add-biz-heading">
          <h3 id="add-biz-heading" className="section-title" style={{ marginBlockEnd: '0.75rem' }}>
            Registar Negócio ou Unidade
          </h3>
          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="biz-kind">Tipo de Negócio</label>
              <select
                id="biz-kind"
                value={kind}
                onChange={(e) => handleKindChange(e.target.value as BusinessKind)}
              >
                {(Object.keys(BUSINESS_KIND_LABELS) as BusinessKind[]).map((k) => (
                  <option key={k} value={k}>
                    {BUSINESS_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
              <span className="field-hint">{PRESETS[kind].hint}</span>
            </div>

            <div className="grid-2-responsive">
              <div className="field">
                <label htmlFor="biz-name">Nome / Identificação *</label>
                <input
                  id="biz-name"
                  type="text"
                  required
                  placeholder="Ex.: Carro #1 · Suzuki S-Presso"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="biz-status">Estado</label>
                <select
                  id="biz-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'ativo' | 'planeado')}
                >
                  <option value="ativo">Ativo (a gerar caixa agora)</option>
                  <option value="planeado">Planeado (próxima meta)</option>
                </select>
              </div>
            </div>

            <div className="grid-2-responsive">
              <div className="field">
                <label htmlFor="biz-cap">Capital Investido (Kz)</label>
                <input
                  id="biz-cap"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={50000}
                  value={capital}
                  onChange={(e) => setCapital(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="biz-gross">Receita Bruta Mensal (Kz)</label>
                <input
                  id="biz-gross"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={10000}
                  value={gross}
                  onChange={(e) => setGross(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label htmlFor="biz-maint">Manut./Stock (%)</label>
                <input
                  id="biz-maint"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={maint}
                  onChange={(e) => setMaint(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="biz-repl">Reposição (%)</label>
                <input
                  id="biz-repl"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={repl}
                  onChange={(e) => setRepl(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="biz-other">Seguro/GPS (%)</label>
                <input
                  id="biz-other"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="biz-notes">Notas operacionais</label>
              <input
                id="biz-notes"
                type="text"
                placeholder="Motorista, placa, fornecedor, localização..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg">
              Guardar Negócio
            </button>
          </form>
        </section>
      )}

      {/* Weekly 50/50 Fleet Split Calculator */}
      <section className="card" aria-label="Calculadora semanal da frota">
        <div className="section-head">
          <div>
            <h3 className="section-title">Calculadora Semanal Frota (50/50)</h3>
            <p className="muted" style={{ margin: '0.15rem 0 0' }}>
              Separe manutenção, seguro e reposição no dia que o motorista paga
            </p>
          </div>
          <span className="pastel-icon pastel-orange" aria-hidden="true">
            <Wrench size={17} />
          </span>
        </div>

        <div className="field" style={{ marginBlockEnd: '0.75rem' }}>
          <label htmlFor="weekly-gross">Pagamento semanal do motorista (Kz)</label>
          <input
            id="weekly-gross"
            type="number"
            inputMode="numeric"
            min={0}
            step={5000}
            value={weeklyGross}
            onChange={(e) => setWeeklyGross(Math.max(0, Number(e.target.value) || 0))}
          />
        </div>

        <div className="grid-2">
          <div className="card-flat" style={{ borderLeft: '4px solid var(--orange)' }}>
            <div className="muted" style={{ fontSize: '0.73rem' }}>
              50% Conta Blindada
            </div>
            <strong className="num" style={{ fontSize: '1.02rem' }}>
              {formatKz(weeklySplit.blindedTotalKz)}
            </strong>
            <div className="muted num" style={{ fontSize: '0.7rem', marginBlockStart: '0.2rem' }}>
              Man. {formatKzCompact(weeklySplit.maintenanceKz)} · Seg{' '}
              {formatKzCompact(weeklySplit.insuranceGpsKz)} · Rep{' '}
              {formatKzCompact(weeklySplit.replacementKz)}
            </div>
          </div>
          <div className="card-flat" style={{ borderLeft: '4px solid var(--lime-deep)' }}>
            <div className="muted" style={{ fontSize: '0.73rem' }}>
              50% Lucro Livre
            </div>
            <strong className="num" style={{ fontSize: '1.02rem', color: 'var(--lime-deep)' }}>
              {formatKz(weeklySplit.freeProfitKz)}
            </strong>
            <div className="muted" style={{ fontSize: '0.7rem', marginBlockStart: '0.2rem' }}>
              Vai p/ próximo carro ou Dólar
            </div>
          </div>
        </div>
      </section>

      {/* Business Cards */}
      <section className="stack" aria-label="Lista de negócios paralelos">
        {businesses.map((item) => {
          const br = calculateBusinessBreakdown(item);
          return (
            <article key={item.id} className="card">
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <span
                      className={`badge ${item.status === 'ativo' ? 'badge-lime' : 'badge-neutral'}`}
                    >
                      {item.status === 'ativo' ? 'Ativo' : 'Planeado'}
                    </span>
                    <span className="badge badge-orange">{BUSINESS_KIND_LABELS[item.kind]}</span>
                  </div>
                  <h3 style={{ fontSize: '0.96rem', fontWeight: 800, marginBlockStart: '0.4rem' }}>
                    {item.name}
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onToggleStatus(item.id)}
                  >
                    <CheckCircle2 size={14} aria-hidden="true" />
                    {item.status === 'ativo' ? 'Pausar' : 'Ativar'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    aria-label={`Remover ${item.name}`}
                    onClick={() => onDeleteBusiness(item.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid-3" style={{ marginBlockStart: '0.7rem' }}>
                <div className="card-flat">
                  <div className="muted" style={{ fontSize: '0.72rem' }}>
                    Capital
                  </div>
                  <strong className="num">{formatKzCompact(item.investedCapitalKz)}</strong>
                </div>
                <div className="card-flat">
                  <div className="muted" style={{ fontSize: '0.72rem' }}>
                    Bruto / Custos
                  </div>
                  <strong className="num">
                    {formatKzCompact(br.grossKz)} / -{formatKzCompact(br.blindedReserveKz)}
                  </strong>
                </div>
                <div className="card-flat">
                  <div className="muted" style={{ fontSize: '0.72rem' }}>
                    Lucro Livre
                  </div>
                  <strong className="num" style={{ color: 'var(--lime-deep)' }}>
                    {formatKzCompact(br.netFreeProfitKz)}/mês
                  </strong>
                  {br.annualizedCashOnCashPct > 0 && (
                    <div className="muted num" style={{ fontSize: '0.7rem' }}>
                      {formatPct(br.annualizedCashOnCashPct, 0)} a.a.
                    </div>
                  )}
                </div>
              </div>

              {item.notes && (
                <p className="muted" style={{ margin: '0.55rem 0 0', fontSize: '0.78rem' }}>
                  {item.notes}
                </p>
              )}
            </article>
          );
        })}
      </section>

      {/* Strategic Matrix */}
      <section className="card" aria-labelledby="matrix-title">
        <h2 id="matrix-title" className="section-title" style={{ marginBlockEnd: '0.75rem' }}>
          Onde entra cada Negócio em Angola?
        </h2>
        <div className="grid-2-responsive">
          <div className="card-flat">
            <div className="row-between">
              <strong style={{ fontSize: '0.84rem' }}>
                <Briefcase size={14} aria-hidden="true" /> Serviços / Freelance
              </strong>
              <span className="badge badge-lime">M1–M12</span>
            </div>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.78rem' }}>
              Capital quase zero, margem 70%–90%. Acelera o início já hoje (em Kz ou remoto USD).
            </p>
          </div>

          <div className="card-flat">
            <div className="row-between">
              <strong style={{ fontSize: '0.84rem' }}>
                <Package size={14} aria-hidden="true" /> Comércio / Importação
              </strong>
              <span className="badge badge-orange">M6–M36</span>
            </div>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.78rem' }}>
              Entrada de 1,5M–4M Kz e giro rápido (30%–60% a.a.), mas exige venda ativa e stock.
            </p>
          </div>

          <div className="card-flat">
            <div className="row-between">
              <strong style={{ fontSize: '0.84rem' }}>
                <Car size={14} aria-hidden="true" /> Frota de Carros
              </strong>
              <span className="badge badge-orange">A1,5–A5</span>
            </div>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.78rem' }}>
              ~10M Kz/carro, 235k–250k/mês líq. Trave em 4–6 carros e drene tudo p/ Dólar + BODIVA.
            </p>
          </div>

          <div className="card-flat">
            <div className="row-between">
              <strong style={{ fontSize: '0.84rem' }}>
                <Building2 size={14} aria-hidden="true" /> Imóveis / Quartos
              </strong>
              <span className="badge badge-blue">A5–A10</span>
            </div>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.78rem' }}>
              15M–35M Kz, rende ~14%–18% a.a., mas não deprecia como carro e substitui a frota.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

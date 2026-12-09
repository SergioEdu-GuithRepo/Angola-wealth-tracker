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
      {/* Header & Totals */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="section-title">Motor 1 · Negócios Paralelos em Angola</h2>
            <p className="muted" style={{ margin: '0.2rem 0 0' }}>
              Aceleradores locais de caixa para alimentar BODIVA (Kz) e Dólar (IBKR)
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowForm((v) => !v)}
            aria-expanded={showForm}
          >
            <Plus size={16} aria-hidden="true" />
            {showForm ? 'Fechar' : 'Adicionar Negócio'}
          </button>
        </div>

        <div className="split-grid">
          <div className="split-cell">
            <span>Lucro Líquido Ativo / mês</span>
            <strong className="num" style={{ color: 'var(--brand)' }}>
              {formatKz(activeNetTotal)}
            </strong>
          </div>
          <div className="split-cell">
            <span>Em Pipeline (Planeados)</span>
            <strong className="num">{formatKz(plannedNetTotal)}/mês</strong>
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
              <label htmlFor="biz-kind">Tipo de Negócio Paralelo</label>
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

            <div className="grid-2">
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

            <div className="grid-2">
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
                <label htmlFor="biz-maint">Manutenção / Stock (%)</label>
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
                <label htmlFor="biz-repl">Fundo Reposição (%)</label>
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
                <label htmlFor="biz-other">Seguro / GPS / Gestor (%)</label>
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

            <button type="submit" className="btn btn-primary">
              Guardar Negócio
            </button>
          </form>
        </section>
      )}

      {/* Weekly Fleet Split Calculator */}
      <section className="card" aria-label="Calculadora semanal da frota">
        <div className="row-between" style={{ marginBlockEnd: '0.6rem' }}>
          <div>
            <h3 className="section-title">Divisão Semanal Obrigatória (Carro Yango 50/50)</h3>
            <p className="muted" style={{ margin: '0.15rem 0 0' }}>
              Digite o valor semanal recebido do motorista para separar o que é blindado vs. lucro
            </p>
          </div>
          <Wrench size={18} aria-hidden="true" color="var(--gold)" />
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
          <div className="split-cell" style={{ borderLeft: '4px solid var(--gold)' }}>
            <span>Conta Blindada BODIVA (50% — NÃO GASTAR)</span>
            <strong className="num">{formatKz(weeklySplit.blindedTotalKz)}</strong>
            <span className="num">
              Manut. {formatKzCompact(weeklySplit.maintenanceKz)} · Seg/GPS{' '}
              {formatKzCompact(weeklySplit.insuranceGpsKz)} · Reposição{' '}
              {formatKzCompact(weeklySplit.replacementKz)}
            </span>
          </div>
          <div className="split-cell" style={{ borderLeft: '4px solid var(--brand)' }}>
            <span>Lucro Livre p/ Investir (50%)</span>
            <strong className="num" style={{ color: 'var(--brand)' }}>
              {formatKz(weeklySplit.freeProfitKz)}
            </strong>
            <span>Vai para Compra do Próximo Carro / IBKR / BODIVA</span>
          </div>
        </div>
      </section>

      {/* Active & Planned Business Cards */}
      <section className="stack" aria-label="Lista de negócios paralelos">
        {businesses.map((item) => {
          const br = calculateBusinessBreakdown(item);
          return (
            <article key={item.id} className="card">
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <span
                      className={`badge ${item.status === 'ativo' ? 'badge-brand' : 'badge-neutral'}`}
                    >
                      {item.status === 'ativo' ? 'Ativo' : 'Planeado'}
                    </span>
                    <span className="badge badge-gold">{BUSINESS_KIND_LABELS[item.kind]}</span>
                  </div>
                  <h3 style={{ fontSize: '0.98rem', marginBlockStart: '0.4rem' }}>{item.name}</h3>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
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
                <div className="split-cell">
                  <span>Capital Investido</span>
                  <strong className="num">{formatKzCompact(item.investedCapitalKz)}</strong>
                </div>
                <div className="split-cell">
                  <span>Bruto / Provisões</span>
                  <strong className="num">
                    {formatKzCompact(br.grossKz)} / -{formatKzCompact(br.blindedReserveKz)}
                  </strong>
                </div>
                <div className="split-cell">
                  <span>Lucro Líquido Livre</span>
                  <strong className="num" style={{ color: 'var(--brand)' }}>
                    {formatKz(br.netFreeProfitKz)}/mês
                  </strong>
                  {br.annualizedCashOnCashPct > 0 && (
                    <span className="num">Cash-on-Cash: {formatPct(br.annualizedCashOnCashPct, 0)} a.a.</span>
                  )}
                </div>
              </div>

              {item.notes && (
                <p className="muted" style={{ margin: '0.6rem 0 0', fontSize: '0.8rem' }}>
                  {item.notes}
                </p>
              )}
            </article>
          );
        })}
      </section>

      {/* Strategic Matrix: Where Each Parallel Business Fits in Angola */}
      <section className="card" aria-labelledby="matrix-title">
        <div className="card-header">
          <div>
            <h2 id="matrix-title" className="section-title">
              Onde entra cada Negócio Paralelo em Angola?
            </h2>
            <p className="muted" style={{ margin: '0.2rem 0 0' }}>
              Cada negócio tem um momento certo no plano de 10 anos — nunca misture as fases:
            </p>
          </div>
        </div>

        <div className="grid-2">
          <div className="split-cell">
            <div className="row-between">
              <strong>
                <Briefcase size={14} aria-hidden="true" /> 1. Serviços / Freelance (USD ou Kz)
              </strong>
              <span className="badge badge-brand">Meses 1–12</span>
            </div>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.8rem' }}>
              Capital quase zero, margem de 70%–90%. Entra <strong>já hoje</strong> para acelerar os
              750k → 1,1M Kz/mês sem arriscar capital. Se faturar em USD, alimenta a IBKR direto!
            </p>
          </div>

          <div className="split-cell">
            <div className="row-between">
              <strong>
                <Package size={14} aria-hidden="true" /> 2. Comércio / Importação
              </strong>
              <span className="badge badge-gold">Meses 6–36</span>
            </div>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.8rem' }}>
              Capital inicial menor que carro (1,5M–4M Kz). Maior giro (30%–60% a.a.), mas exige
              venda ativa, controlo de stock e logística aduaneira. Ótimo antes ou em paralelo ao 1º
              carro.
            </p>
          </div>

          <div className="split-cell">
            <div className="row-between">
              <strong>
                <Car size={14} aria-hidden="true" /> 3. Frota de Carros (Yango/Heetch)
              </strong>
              <span className="badge badge-gold">Anos 1,5–5</span>
            </div>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.8rem' }}>
              Capital médio (10M Kz/carro), gera ~25%–30% a.a. líquido previsível (235k/mês/carro).
              Teto saudável: 4 a 6 carros. Trave a compra e drene o lucro para Dólar + BODIVA!
            </p>
          </div>

          <div className="split-cell">
            <div className="row-between">
              <strong>
                <Building2 size={14} aria-hidden="true" /> 4. Imóveis / Quartos / Anexos
              </strong>
              <span className="badge badge-blue">Anos 5–10</span>
            </div>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.8rem' }}>
              Capital maior (15M–35M Kz), retorno de aluguer menor (~14%–18% a.a.), <strong>MAS</strong>{' '}
              não deprecia como carro e dá muito menos trabalho. Entra na fase de consolidação para
              substituir a frota!
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

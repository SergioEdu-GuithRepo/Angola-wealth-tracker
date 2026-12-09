import { useRef, useState } from 'react';
import { Download, FileJson, PlusCircle, Trash2, Upload } from 'lucide-react';
import { calculateFleetWeeklySplit } from '../domain/engine';
import { formatKz, formatUsd, LEDGER_CATEGORY_LABELS } from '../domain/format';
import type { BusinessItem, LedgerCategory, LedgerEntry } from '../domain/types';

interface LedgerTabProps {
  ledger: LedgerEntry[];
  businesses: BusinessItem[];
  fxUsdKz: number;
  onAddEntry: (entry: Omit<LedgerEntry, 'id'>, autoSyncBalances: boolean) => void;
  onDeleteEntry: (id: string) => void;
  onExportExcel: () => void;
  onExportJson: () => void;
  onImportJson: (text: string) => void;
}

export function LedgerTab({
  ledger,
  businesses,
  fxUsdKz,
  onAddEntry,
  onDeleteEntry,
  onExportExcel,
  onExportJson,
  onImportJson,
}: LedgerTabProps) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<LedgerCategory>('salario_aporte');
  const [amountKz, setAmountKz] = useState('750000');
  const [businessId, setBusinessId] = useState('');
  const [note, setNote] = useState('');
  const [autoSync, setAutoSync] = useState(true);
  const [filter, setFilter] = useState<LedgerCategory | 'all'>('all');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const numericKz = Math.max(0, Number(amountKz) || 0);
  const fleetPreview = category === 'frota_receita' ? calculateFleetWeeklySplit(numericKz) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numericKz <= 0) return;
    onAddEntry(
      {
        date,
        category,
        amountKz: numericKz,
        amountUsd: category === 'remessa_usd' ? Number((numericKz / Math.max(1, fxUsdKz)).toFixed(2)) : undefined,
        businessId: businessId || undefined,
        note: note.trim() || LEDGER_CATEGORY_LABELS[category],
      },
      autoSync,
    );
    setNote('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportJson(text);
      setImportStatus('Backup restaurado com sucesso!');
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : 'Erro ao importar ficheiro.');
    } finally {
      e.target.value = '';
    }
  };

  const filtered = filter === 'all' ? ledger : ledger.filter((t) => t.category === filter);

  return (
    <div className="stack">
      {/* Quick Entry Form */}
      <section className="card" aria-labelledby="ledger-form-title">
        <h2 id="ledger-form-title" className="section-title" style={{ marginBlockEnd: '0.75rem' }}>
          Novo Lançamento no Celular
        </h2>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="tx-cat">Tipo de Lançamento</label>
              <select
                id="tx-cat"
                value={category}
                onChange={(e) => {
                  const next = e.target.value as LedgerCategory;
                  setCategory(next);
                  if (next === 'salario_aporte') setAmountKz('750000');
                  else if (next === 'frota_receita') setAmountKz('125000');
                }}
              >
                {(Object.keys(LEDGER_CATEGORY_LABELS) as LedgerCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {LEDGER_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="tx-date">Data</label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="tx-amount">Valor (Kz) *</label>
              <input
                id="tx-amount"
                type="number"
                inputMode="numeric"
                required
                min={1}
                step={5000}
                value={amountKz}
                onChange={(e) => setAmountKz(e.target.value)}
              />
              {numericKz > 0 && (
                <span className="field-hint num">
                  ≈ {formatUsd(numericKz / Math.max(1, fxUsdKz), 2)} (a {fxUsdKz} Kz/US$)
                </span>
              )}
            </div>

            {(category === 'frota_receita' ||
              category === 'negocio_receita' ||
              category === 'manutencao_frota') && (
              <div className="field">
                <label htmlFor="tx-biz">Negócio / Carro Associado</label>
                <select
                  id="tx-biz"
                  value={businessId}
                  onChange={(e) => setBusinessId(e.target.value)}
                >
                  <option value="">Geral</option>
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {fleetPreview && (
            <div className="split-grid">
              <div className="split-cell" style={{ borderLeft: '4px solid var(--gold)' }}>
                <span>50% → Conta Blindada Frota</span>
                <strong className="num">{formatKz(fleetPreview.blindedTotalKz)}</strong>
              </div>
              <div className="split-cell" style={{ borderLeft: '4px solid var(--brand)' }}>
                <span>50% → Lucro Livre (BODIVA)</span>
                <strong className="num" style={{ color: 'var(--brand)' }}>
                  {formatKz(fleetPreview.freeProfitKz)}
                </strong>
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="tx-note">Nota / Referência</label>
            <input
              id="tx-note"
              type="text"
              placeholder="Ex.: Semana 12 Carro #1, Compra BT 182d, Envio SWIFT..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
            />
            Atualizar automaticamente os saldos BODIVA / Conta Blindada / Lote SWIFT
          </label>

          <button type="submit" className="btn btn-primary">
            <PlusCircle size={17} aria-hidden="true" />
            Registar Lançamento
          </button>
        </form>
      </section>

      {/* Export & Backup Card */}
      <section className="card" aria-labelledby="backup-title">
        <h2 id="backup-title" className="section-title" style={{ marginBlockEnd: '0.35rem' }}>
          Exportar Excel &amp; Backup do Celular
        </h2>
        <p className="muted" style={{ margin: '0 0 0.75rem' }}>
          Os seus dados ficam guardados localmente no seu telemóvel. Faça backup JSON mensal ou
          baixe o Excel atualizado a qualquer momento:
        </p>

        <div className="grid-3">
          <button type="button" className="btn btn-primary" onClick={onExportExcel}>
            <Download size={16} aria-hidden="true" />
            Baixar Excel (.xlsx)
          </button>
          <button type="button" className="btn" onClick={onExportJson}>
            <FileJson size={16} aria-hidden="true" />
            Guardar Backup JSON
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            <Upload size={16} aria-hidden="true" />
            Restaurar JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            onChange={handleFileChange}
          />
        </div>

        {importStatus && (
          <p role="status" className="muted" style={{ marginBlockStart: '0.6rem', fontWeight: 600 }}>
            {importStatus}
          </p>
        )}
      </section>

      {/* History List */}
      <section className="card" aria-labelledby="history-title">
        <div className="card-header">
          <h2 id="history-title" className="section-title">
            Histórico ({filtered.length})
          </h2>
          <select
            aria-label="Filtrar lançamentos por categoria"
            style={{ width: 'auto', minWidth: '170px' }}
            value={filter}
            onChange={(e) => setFilter(e.target.value as LedgerCategory | 'all')}
          >
            <option value="all">Todas as categorias</option>
            {(Object.keys(LEDGER_CATEGORY_LABELS) as LedgerCategory[]).map((k) => (
              <option key={k} value={k}>
                {LEDGER_CATEGORY_LABELS[k]}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <p className="muted">Sem lançamentos registados nesta categoria ainda.</p>
        ) : (
          <div className="stack" style={{ gap: '0.55rem' }}>
            {filtered.map((tx) => {
              const isOutflow = tx.category === 'manutencao_frota';
              return (
                <div
                  key={tx.id}
                  className="row-between"
                  style={{
                    padding: '0.65rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-alt)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className={`badge ${isOutflow ? 'badge-danger' : 'badge-brand'}`}>
                        {LEDGER_CATEGORY_LABELS[tx.category]}
                      </span>
                      <span className="muted num" style={{ fontSize: '0.75rem' }}>
                        {tx.date}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.86rem', marginBlockStart: '0.2rem' }}>{tx.note}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <strong
                      className="num"
                      style={{ color: isOutflow ? 'var(--danger)' : 'var(--brand)', fontSize: '0.9rem' }}
                    >
                      {isOutflow ? '-' : '+'}
                      {formatKz(tx.amountKz)}
                    </strong>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      aria-label="Apagar lançamento"
                      onClick={() => onDeleteEntry(tx.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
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

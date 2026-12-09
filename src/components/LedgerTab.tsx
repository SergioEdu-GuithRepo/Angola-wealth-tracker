import { useRef, useState } from 'react';
import { Delete, Download, FileJson, Trash2, Upload } from 'lucide-react';
import { calculateFleetWeeklySplit } from '../domain/engine';
import { formatKz, formatKzCompact, formatUsd, LEDGER_CATEGORY_LABELS } from '../domain/format';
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

const QUICK_AMOUNTS = [
  { label: '125k', value: 125_000 },
  { label: '250k', value: 250_000 },
  { label: '500k', value: 500_000 },
  { label: '750k', value: 750_000 },
  { label: '1,5M', value: 1_500_000 },
];

const SHORT_CAT_LABELS: Record<LedgerCategory, string> = {
  salario_aporte: 'Salário',
  frota_receita: 'Frota 50/50',
  negocio_receita: 'Negócio',
  manutencao_frota: 'Manutenção',
  aporte_bodiva: 'BODIVA',
  remessa_usd: 'SWIFT USD',
  dividendo_juro: 'Dividendos',
};

function txAvatarStyle(cat: LedgerCategory): { initials: string; cls: string } {
  switch (cat) {
    case 'salario_aporte':
      return { initials: 'SL', cls: 'tx-avatar-teal' };
    case 'frota_receita':
      return { initials: 'FR', cls: 'tx-avatar-lime' };
    case 'negocio_receita':
      return { initials: 'NG', cls: 'tx-avatar-dark' };
    case 'manutencao_frota':
      return { initials: 'MN', cls: 'tx-avatar-danger' };
    case 'remessa_usd':
      return { initials: 'US', cls: 'tx-avatar-dark' };
    default:
      return { initials: 'BD', cls: 'tx-avatar-teal' };
  }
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
  const [subView, setSubView] = useState<'keypad' | 'history'>('keypad');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<LedgerCategory>('salario_aporte');
  const [rawDigits, setRawDigits] = useState('750000');
  const [businessId, setBusinessId] = useState('');
  const [note, setNote] = useState('');
  const [autoSync, setAutoSync] = useState(true);
  const [filter, setFilter] = useState<LedgerCategory | 'all'>('all');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const numericKz = Math.max(0, Number(rawDigits) || 0);
  const fleetPreview = category === 'frota_receita' ? calculateFleetWeeklySplit(numericKz) : null;

  const handleKeyPress = (key: string) => {
    if (key === 'del') {
      setRawDigits((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    setRawDigits((prev) => {
      const cleaned = prev === '0' ? '' : prev;
      const next = `${cleaned}${key}`;
      return next.length > 10 ? prev : next;
    });
  };

  const handleSelectCategory = (next: LedgerCategory) => {
    setCategory(next);
    if (next === 'salario_aporte') setRawDigits('750000');
    else if (next === 'frota_receita') setRawDigits('125000');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (numericKz <= 0) return;
    onAddEntry(
      {
        date,
        category,
        amountKz: numericKz,
        amountUsd:
          category === 'remessa_usd'
            ? Number((numericKz / Math.max(1, fxUsdKz)).toFixed(2))
            : undefined,
        businessId: businessId || undefined,
        note: note.trim() || LEDGER_CATEGORY_LABELS[category],
      },
      autoSync,
    );
    setNote('');
    setSubView('history');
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
      {/* Sub-view switcher (Keypad Entry vs Transaction History) */}
      <div className="pill-tabs" role="group" aria-label="Alternar entre lançar valor e histórico">
        <button
          type="button"
          className="pill-tab"
          aria-pressed={subView === 'keypad'}
          onClick={() => setSubView('keypad')}
        >
          Lançar Valor
        </button>
        <button
          type="button"
          className="pill-tab"
          aria-pressed={subView === 'history'}
          onClick={() => setSubView('history')}
        >
          Histórico ({ledger.length})
        </button>
      </div>

      {subView === 'keypad' ? (
        <form className="stack" onSubmit={handleSubmit}>
          {/* Category Pills */}
          <div className="pill-tabs" role="group" aria-label="Categoria do lançamento">
            {(Object.keys(SHORT_CAT_LABELS) as LedgerCategory[]).map((k) => (
              <button
                key={k}
                type="button"
                className="pill-tab"
                aria-pressed={category === k}
                onClick={() => handleSelectCategory(k)}
              >
                {SHORT_CAT_LABELS[k]}
              </button>
            ))}
          </div>

          {/* Giant Amount Display + Quick Presets (Image 1 Top-Right Style!) */}
          <section className="amount-display-box" aria-label="Valor do lançamento">
            <div className="muted" style={{ fontWeight: 600, marginBlockEnd: '0.25rem' }}>
              {LEDGER_CATEGORY_LABELS[category]}
            </div>
            <div className="amount-giant num">
              <span>{numericKz.toLocaleString('pt-AO')}</span>
              <span className="lime-caret" aria-hidden="true" />
              <span style={{ fontSize: '1.15rem', color: 'var(--muted)', fontWeight: 700 }}>
                Kz
              </span>
            </div>
            <div className="muted num" style={{ marginBlockStart: '0.2rem' }}>
              ≈ {formatUsd(numericKz / Math.max(1, fxUsdKz), 2)} · Introduza o valor
            </div>

            <div className="preset-row">
              {QUICK_AMOUNTS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={`preset-chip ${numericKz === p.value ? 'is-selected' : ''}`}
                  onClick={() => setRawDigits(String(p.value))}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </section>

          {/* Auto 50/50 Fleet Split Preview */}
          {fleetPreview && (
            <div className="grid-2">
              <div className="card-flat" style={{ borderLeft: '4px solid var(--orange)' }}>
                <div className="muted" style={{ fontSize: '0.74rem' }}>
                  50% Conta Blindada
                </div>
                <strong className="num">{formatKz(fleetPreview.blindedTotalKz)}</strong>
              </div>
              <div className="card-flat" style={{ borderLeft: '4px solid var(--lime-deep)' }}>
                <div className="muted" style={{ fontSize: '0.74rem' }}>
                  50% Lucro Livre
                </div>
                <strong className="num" style={{ color: 'var(--lime-deep)' }}>
                  {formatKz(fleetPreview.freeProfitKz)}
                </strong>
              </div>
            </div>
          )}

          {/* Optional Note & Date */}
          <div className="card" style={{ padding: '0.85rem' }}>
            <div className="grid-2-responsive">
              <div className="field">
                <label htmlFor="tx-note">Descrição / Nota</label>
                <input
                  id="tx-note"
                  type="text"
                  placeholder="Ex.: Semana 12 Carro #1, Aporte BT..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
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

            {(category === 'frota_receita' ||
              category === 'negocio_receita' ||
              category === 'manutencao_frota') && (
              <div className="field" style={{ marginBlockStart: '0.65rem' }}>
                <label htmlFor="tx-biz">Negócio / Carro</label>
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

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.8rem',
                marginBlockStart: '0.65rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
              />
              Atualizar saldos BODIVA / Conta Blindada / SWIFT automaticamente
            </label>
          </div>

          {/* Tactile Mobile Numeric Keypad (Image 1 Top-Right Style!) */}
          <div className="card" style={{ padding: '0.75rem' }}>
            <div className="keypad-grid" role="group" aria-label="Teclado numérico">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'].map((k) => (
                <button
                  key={k}
                  type="button"
                  className="key-btn num"
                  onClick={() => handleKeyPress(k)}
                >
                  {k}
                </button>
              ))}
              <button
                type="button"
                className="key-btn"
                aria-label="Apagar último dígito"
                onClick={() => handleKeyPress('del')}
              >
                <Delete size={20} aria-hidden="true" />
              </button>
            </div>

            <button type="submit" className="btn btn-primary btn-lg">
              Registar {formatKzCompact(numericKz)}
            </button>
          </div>
        </form>
      ) : (
        <div className="stack">
          {/* Filter Pills (Image 1 Bottom-Right Style!) */}
          <div className="pill-tabs" role="group" aria-label="Filtrar histórico">
            <button
              type="button"
              className="pill-tab"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              Todos
            </button>
            {(Object.keys(SHORT_CAT_LABELS) as LedgerCategory[]).map((k) => (
              <button
                key={k}
                type="button"
                className="pill-tab"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
              >
                {SHORT_CAT_LABELS[k]}
              </button>
            ))}
          </div>

          {/* Transaction History Card */}
          <section className="card" aria-label="Histórico de lançamentos">
            <div className="section-head">
              <h2 className="section-title">Histórico de Movimentos</h2>
              <span className="badge badge-neutral num">{filtered.length}</span>
            </div>

            {filtered.length === 0 ? (
              <p className="muted">Sem movimentos nesta categoria.</p>
            ) : (
              <div>
                {filtered.map((tx) => {
                  const isOut = tx.category === 'manutencao_frota';
                  const av = txAvatarStyle(tx.category);
                  return (
                    <div key={tx.id} className="tx-row">
                      <div className="tx-left">
                        <div className={`tx-avatar ${av.cls}`} aria-hidden="true">
                          {av.initials}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="tx-title">{tx.note}</div>
                          <div className="tx-sub num">
                            {tx.date} · {SHORT_CAT_LABELS[tx.category]}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <div className="tx-right">
                          <span
                            className={`tx-amount num ${isOut ? 'tx-amount-out' : 'tx-amount-in'}`}
                          >
                            {isOut ? '-' : '+'}
                            {formatKzCompact(tx.amountKz)}
                          </span>
                          <span className="tx-sub">{isOut ? 'Saída' : 'Entrada'}</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          aria-label="Apagar movimento"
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

          {/* Export & Backup Card */}
          <section className="card" aria-labelledby="backup-title">
            <h2 id="backup-title" className="section-title" style={{ marginBlockEnd: '0.25rem' }}>
              Excel &amp; Backup do Telemóvel
            </h2>
            <p className="muted" style={{ margin: '0 0 0.75rem' }}>
              Os dados ficam guardados no seu telemóvel. Exporte para Excel ou guarde cópia JSON:
            </p>
            <div className="grid-3">
              <button type="button" className="btn btn-primary" onClick={onExportExcel}>
                <Download size={16} aria-hidden="true" />
                Excel (.xlsx)
              </button>
              <button type="button" className="btn" onClick={onExportJson}>
                <FileJson size={16} aria-hidden="true" />
                Backup JSON
              </button>
              <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                <Upload size={16} aria-hidden="true" />
                Restaurar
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
              <p role="status" className="muted" style={{ marginBlockStart: '0.6rem', fontWeight: 700 }}>
                {importStatus}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

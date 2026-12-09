import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Home,
  Moon,
  Plus,
  Settings,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { BusinessesTab } from './components/BusinessesTab';
import { DashboardTab } from './components/DashboardTab';
import { LedgerTab } from './components/LedgerTab';
import { PortfolioTab } from './components/PortfolioTab';
import { SimulatorTab } from './components/SimulatorTab';
import { createDefaultState } from './domain/defaultState';
import {
  calculateFleetWeeklySplit,
  calculatePortfolioSummary,
  runWealthSimulation,
} from './domain/engine';
import { exportStateToExcel } from './domain/excelExport';
import {
  exportStateAsJson,
  loadAppState,
  parseImportedStateJson,
  saveAppState,
} from './domain/storage';
import type {
  AppState,
  BodivaHolding,
  BusinessItem,
  LedgerEntry,
  PlanConfig,
  SimulatorParams,
  UsdHolding,
} from './domain/types';

type TabKey = 'dashboard' | 'simulator' | 'ledger' | 'businesses' | 'portfolio';

const TAB_TITLES: Record<TabKey, string> = {
  dashboard: 'Minha Conta',
  simulator: 'Estatísticas',
  ledger: 'Lançar & Histórico',
  businesses: 'Negócios Locais',
  portfolio: 'Carteira Kz · USD',
};

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [toast, setToast] = useState<string | null>(null);

  const settingsDialogRef = useRef<HTMLDialogElement>(null);

  const [draftSalary, setDraftSalary] = useState(String(state.config.monthlySalaryKz));
  const [draftSavings, setDraftSavings] = useState(String(state.config.monthlySavingsKz));
  const [draftFx, setDraftFx] = useState(String(state.config.fxUsdKz));
  const [draftTargetMin, setDraftTargetMin] = useState(String(state.config.targetPassiveMinKz));
  const [draftTargetMax, setDraftTargetMax] = useState(String(state.config.targetPassiveMaxKz));
  const [draftSwiftFee, setDraftSwiftFee] = useState(String(state.config.swiftFeeUsd));
  const [draftSwiftBatch, setDraftSwiftBatch] = useState(String(state.config.swiftBatchTargetUsd));

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const summary = useMemo(() => calculatePortfolioSummary(state), [state]);
  const simulation = useMemo(
    () => runWealthSimulation(state.config.simulator, state.config.fxUsdKz),
    [state.config.simulator, state.config.fxUsdKz],
  );

  const alertCount =
    (summary.emergencyProgressPct < 100 ? 1 : 0) +
    (summary.usEstateTaxWarning ? 1 : 0) +
    (summary.swiftReadyToSend ? 1 : 0);

  const openSettings = () => {
    setDraftSalary(String(state.config.monthlySalaryKz));
    setDraftSavings(String(state.config.monthlySavingsKz));
    setDraftFx(String(state.config.fxUsdKz));
    setDraftTargetMin(String(state.config.targetPassiveMinKz));
    setDraftTargetMax(String(state.config.targetPassiveMaxKz));
    setDraftSwiftFee(String(state.config.swiftFeeUsd));
    setDraftSwiftBatch(String(state.config.swiftBatchTargetUsd));
    settingsDialogRef.current?.showModal();
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const nextSavings = Math.max(0, Number(draftSavings) || 750_000);
    const nextConfig: PlanConfig = {
      ...state.config,
      monthlySalaryKz: Math.max(0, Number(draftSalary) || 1_500_000),
      monthlySavingsKz: nextSavings,
      fxUsdKz: Math.max(1, Number(draftFx) || 930),
      targetPassiveMinKz: Math.max(100_000, Number(draftTargetMin) || 2_000_000),
      targetPassiveMaxKz: Math.max(100_000, Number(draftTargetMax) || 3_000_000),
      swiftFeeUsd: Math.max(0, Number(draftSwiftFee) || 40),
      swiftBatchTargetUsd: Math.max(100, Number(draftSwiftBatch) || 3_000),
      simulator: {
        ...state.config.simulator,
        monthlySavingsKz: nextSavings,
      },
    };
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString().slice(0, 10),
      config: nextConfig,
    }));
    settingsDialogRef.current?.close();
    showToast('Plano atualizado!');
  };

  const handleExportExcel = async () => {
    try {
      await exportStateToExcel(state);
      showToast('Planilha Excel (.xlsx) descarregada!');
    } catch {
      showToast('Não foi possível gerar o Excel neste navegador.');
    }
  };

  const handleAddBusiness = (item: Omit<BusinessItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString().slice(0, 10),
      businesses: [{ ...item, id: `biz-${Date.now()}` }, ...prev.businesses],
    }));
    showToast('Negócio adicionado!');
  };

  const handleToggleBusiness = (id: string) => {
    setState((prev) => ({
      ...prev,
      businesses: prev.businesses.map((b) =>
        b.id === id ? { ...b, status: b.status === 'ativo' ? 'planeado' : 'ativo' } : b,
      ),
    }));
  };

  const handleDeleteBusiness = (id: string) => {
    setState((prev) => ({
      ...prev,
      businesses: prev.businesses.filter((b) => b.id !== id),
    }));
  };

  const handleUpdateBodivaBalance = (id: string, balanceKz: number) => {
    setState((prev) => ({
      ...prev,
      bodiva: prev.bodiva.map((h) => (h.id === id ? { ...h, balanceKz } : h)),
    }));
  };

  const handleAddBodiva = (item: Omit<BodivaHolding, 'id'>) => {
    setState((prev) => ({
      ...prev,
      bodiva: [...prev.bodiva, { ...item, id: `bod-${Date.now()}` }],
    }));
    showToast('Ativo BODIVA adicionado!');
  };

  const handleDeleteBodiva = (id: string) => {
    setState((prev) => ({
      ...prev,
      bodiva: prev.bodiva.filter((h) => h.id !== id),
    }));
  };

  const handleUpdateUsdShares = (id: string, shares: number, currentPriceUsd: number) => {
    setState((prev) => ({
      ...prev,
      usdHoldings: prev.usdHoldings.map((h) =>
        h.id === id ? { ...h, shares, currentPriceUsd } : h,
      ),
    }));
  };

  const handleAddUsd = (item: Omit<UsdHolding, 'id'>) => {
    setState((prev) => ({
      ...prev,
      usdHoldings: [...prev.usdHoldings, { ...item, id: `usd-${Date.now()}` }],
    }));
    showToast('Ativo em Dólar adicionado!');
  };

  const handleDeleteUsd = (id: string) => {
    setState((prev) => ({
      ...prev,
      usdHoldings: prev.usdHoldings.filter((h) => h.id !== id),
    }));
  };

  const handleUpdateSwiftPool = (poolKz: number) => {
    setState((prev) => ({
      ...prev,
      config: { ...prev.config, pendingSwiftPoolKz: poolKz },
    }));
  };

  const handleUpdateSimulator = (nextSim: SimulatorParams) => {
    setState((prev) => ({
      ...prev,
      config: { ...prev.config, simulator: nextSim },
    }));
  };

  const handleResetSimulator = () => {
    handleUpdateSimulator(createDefaultState().config.simulator);
    showToast('Simulador reposto para o plano de 750k Kz/mês.');
  };

  const handleAddLedger = (entry: Omit<LedgerEntry, 'id'>, autoSync: boolean) => {
    const newTx: LedgerEntry = { ...entry, id: `tx-${Date.now()}` };
    setState((prev) => {
      let nextBodiva = prev.bodiva;
      let nextSwiftPool = prev.config.pendingSwiftPoolKz;

      if (autoSync) {
        const emergIdx = nextBodiva.findIndex((b) => b.kind === 'reserva_liquidez');
        const btIdx = nextBodiva.findIndex((b) => b.kind === 'bt');
        const fleetIdx = nextBodiva.findIndex((b) => b.kind === 'fundo_frota');

        const addToIndex = (list: BodivaHolding[], idx: number, delta: number) =>
          idx >= 0
            ? list.map((h, i) =>
                i === idx ? { ...h, balanceKz: Math.max(0, h.balanceKz + delta) } : h,
              )
            : list;

        if (entry.category === 'salario_aporte') {
          const emergBal = emergIdx >= 0 ? nextBodiva[emergIdx].balanceKz : 0;
          const targetIdx =
            emergBal < prev.config.emergencyTargetKz && emergIdx >= 0
              ? emergIdx
              : btIdx >= 0
                ? btIdx
                : emergIdx;
          nextBodiva = addToIndex(nextBodiva, targetIdx, entry.amountKz);
        } else if (entry.category === 'frota_receita') {
          const split = calculateFleetWeeklySplit(entry.amountKz);
          nextBodiva = addToIndex(nextBodiva, fleetIdx, split.blindedTotalKz);
          nextBodiva = addToIndex(
            nextBodiva,
            btIdx >= 0 ? btIdx : emergIdx,
            split.freeProfitKz,
          );
        } else if (entry.category === 'manutencao_frota') {
          nextBodiva = addToIndex(nextBodiva, fleetIdx, -entry.amountKz);
        } else if (
          entry.category === 'negocio_receita' ||
          entry.category === 'aporte_bodiva' ||
          entry.category === 'dividendo_juro'
        ) {
          nextBodiva = addToIndex(nextBodiva, btIdx >= 0 ? btIdx : emergIdx, entry.amountKz);
        } else if (entry.category === 'remessa_usd') {
          nextSwiftPool = Math.max(0, nextSwiftPool - entry.amountKz);
        }
      }

      return {
        ...prev,
        updatedAt: new Date().toISOString().slice(0, 10),
        config: { ...prev.config, pendingSwiftPoolKz: nextSwiftPool },
        bodiva: nextBodiva,
        ledger: [newTx, ...prev.ledger],
      };
    });
    showToast('Movimento registado!');
  };

  const handleDeleteLedger = (id: string) => {
    setState((prev) => ({
      ...prev,
      ledger: prev.ledger.filter((t) => t.id !== id),
    }));
  };

  const handleImportJson = (text: string) => {
    const imported = parseImportedStateJson(text);
    setState(imported);
    showToast('Backup importado!');
  };

  return (
    <div className="app-shell">
      {/* Clean Neo-Fintech Top Header */}
      <header className="top-header">
        <div className="user-greeting">
          <div className="avatar-circle" aria-hidden="true">
            KZ
          </div>
          <div>
            <div className="greeting-kicker">Kwanza Wealth OS</div>
            <h1 className="greeting-name">{TAB_TITLES[activeTab]}</h1>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="icon-circle-btn"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label="Alternar tema claro ou escuro"
          >
            {theme === 'dark' ? (
              <Sun size={18} aria-hidden="true" />
            ) : (
              <Moon size={18} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="icon-circle-btn"
            onClick={openSettings}
            aria-label="Ajustar premissas do plano"
          >
            <Settings size={18} aria-hidden="true" />
            {alertCount > 0 && <span className="notif-dot">{alertCount}</span>}
          </button>
        </div>
      </header>

      {toast && (
        <div className="alert alert-success" role="status" style={{ marginBlockEnd: '0.85rem' }}>
          {toast}
        </div>
      )}

      <main>
        {activeTab === 'dashboard' && (
          <DashboardTab
            state={state}
            summary={summary}
            simulation={simulation}
            onQuickAdd={() => setActiveTab('ledger')}
            onOpenSettings={openSettings}
            onExportExcel={handleExportExcel}
            onGoToTab={(t) => setActiveTab(t)}
          />
        )}

        {activeTab === 'simulator' && (
          <SimulatorTab
            params={state.config.simulator}
            fxUsdKz={state.config.fxUsdKz}
            simulation={simulation}
            onChangeParams={handleUpdateSimulator}
            onResetDefaults={handleResetSimulator}
          />
        )}

        {activeTab === 'ledger' && (
          <LedgerTab
            ledger={state.ledger}
            businesses={state.businesses}
            fxUsdKz={state.config.fxUsdKz}
            onAddEntry={handleAddLedger}
            onDeleteEntry={handleDeleteLedger}
            onExportExcel={handleExportExcel}
            onExportJson={() => exportStateAsJson(state)}
            onImportJson={handleImportJson}
          />
        )}

        {activeTab === 'businesses' && (
          <BusinessesTab
            businesses={state.businesses}
            onAddBusiness={handleAddBusiness}
            onToggleStatus={handleToggleBusiness}
            onDeleteBusiness={handleDeleteBusiness}
          />
        )}

        {activeTab === 'portfolio' && (
          <PortfolioTab
            config={state.config}
            summary={summary}
            bodiva={state.bodiva}
            usdHoldings={state.usdHoldings}
            onUpdateBodivaBalance={handleUpdateBodivaBalance}
            onAddBodiva={handleAddBodiva}
            onDeleteBodiva={handleDeleteBodiva}
            onUpdateUsdShares={handleUpdateUsdShares}
            onAddUsd={handleAddUsd}
            onDeleteUsd={handleDeleteUsd}
            onUpdateSwiftPool={handleUpdateSwiftPool}
          />
        )}
      </main>

      {/* Native Accessible Modal Dialog */}
      <dialog ref={settingsDialogRef} className="app-dialog" aria-labelledby="settings-title">
        <div className="dialog-inner">
          <div className="dialog-head">
            <h1 id="settings-title">Ajustar Premissas</h1>
            <button
              type="button"
              className="icon-circle-btn"
              aria-label="Fechar configurações"
              onClick={() => settingsDialogRef.current?.close()}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <form className="form-stack" onSubmit={handleSaveSettings}>
            <div className="grid-2-responsive">
              <div className="field">
                <label htmlFor="cfg-sal">Salário Mensal (Kz)</label>
                <input
                  id="cfg-sal"
                  type="number"
                  inputMode="numeric"
                  required
                  value={draftSalary}
                  onChange={(e) => setDraftSalary(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cfg-sav">Aporte Salário (Kz)</label>
                <input
                  id="cfg-sav"
                  type="number"
                  inputMode="numeric"
                  required
                  value={draftSavings}
                  onChange={(e) => setDraftSavings(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2-responsive">
              <div className="field">
                <label htmlFor="cfg-min">Meta Mínima/mês (Kz)</label>
                <input
                  id="cfg-min"
                  type="number"
                  inputMode="numeric"
                  required
                  value={draftTargetMin}
                  onChange={(e) => setDraftTargetMin(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cfg-max">Meta Máxima/mês (Kz)</label>
                <input
                  id="cfg-max"
                  type="number"
                  inputMode="numeric"
                  required
                  value={draftTargetMax}
                  onChange={(e) => setDraftTargetMax(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label htmlFor="cfg-fx">Câmbio Kz/US$</label>
                <input
                  id="cfg-fx"
                  type="number"
                  inputMode="decimal"
                  required
                  value={draftFx}
                  onChange={(e) => setDraftFx(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cfg-swift">SWIFT (US$)</label>
                <input
                  id="cfg-swift"
                  type="number"
                  inputMode="decimal"
                  required
                  value={draftSwiftFee}
                  onChange={(e) => setDraftSwiftFee(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cfg-batch">Lote Alvo (US$)</label>
                <input
                  id="cfg-batch"
                  type="number"
                  inputMode="numeric"
                  required
                  value={draftSwiftBatch}
                  onChange={(e) => setDraftSwiftBatch(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" style={{ marginBlockStart: '0.4rem' }}>
              Guardar Alterações
            </button>
          </form>
        </div>
      </dialog>

      {/* Bottom Navigation Bar with Signature Centered Lime FAB */}
      <nav className="bottom-nav" aria-label="Navegação principal">
        <ul className="bottom-nav-list">
          <li>
            <button
              type="button"
              className="nav-btn"
              aria-current={activeTab === 'dashboard' ? 'page' : undefined}
              onClick={() => setActiveTab('dashboard')}
            >
              <Home size={20} aria-hidden="true" />
              <span>Início</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              className="nav-btn"
              aria-current={activeTab === 'simulator' ? 'page' : undefined}
              onClick={() => setActiveTab('simulator')}
            >
              <BarChart3 size={20} aria-hidden="true" />
              <span>Estatística</span>
            </button>
          </li>
          <li className="nav-fab-wrap">
            <button
              type="button"
              className="nav-fab"
              aria-label="Lançar movimento ou ver histórico"
              aria-current={activeTab === 'ledger' ? 'page' : undefined}
              onClick={() => setActiveTab('ledger')}
            >
              <Plus size={25} strokeWidth={2.6} aria-hidden="true" />
            </button>
          </li>
          <li>
            <button
              type="button"
              className="nav-btn"
              aria-current={activeTab === 'businesses' ? 'page' : undefined}
              onClick={() => setActiveTab('businesses')}
            >
              <Briefcase size={20} aria-hidden="true" />
              <span>Negócios</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              className="nav-btn"
              aria-current={activeTab === 'portfolio' ? 'page' : undefined}
              onClick={() => setActiveTab('portfolio')}
            >
              <Wallet size={20} aria-hidden="true" />
              <span>Carteira</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export default App;

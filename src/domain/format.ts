import type {
  BodivaKind,
  BusinessKind,
  LedgerCategory,
  UsdAssetCategory,
} from './types';

const kzFormatter = new Intl.NumberFormat('pt-AO', {
  maximumFractionDigits: 0,
});

const usdFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatKz(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return `${kzFormatter.format(safe)} Kz`;
}

export function formatKzCompact(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(2).replace('.', ',')}B Kz`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(2).replace('.', ',')}M Kz`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}k Kz`;
  }
  return `${sign}${Math.round(abs)} Kz`;
}

export function formatUsd(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (decimals === 0) {
    return `US$ ${Math.round(safe).toLocaleString('en-US')}`;
  }
  return `US$ ${usdFormatter.format(safe)}`;
}

export function formatPct(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals).replace('.', ',')}%`;
}

export const BUSINESS_KIND_LABELS: Record<BusinessKind, string> = {
  frota_carro: 'Frota · Carro (Yango/Heetch)',
  frota_moto: 'Frota · Moto (Entregas/Táxi)',
  comercio_importacao: 'Comércio / Importação',
  imovel_quartos: 'Imóveis / Quartos / Anexos',
  servicos: 'Serviços / Freelance',
};

export const BODIVA_KIND_LABELS: Record<BodivaKind, string> = {
  reserva_liquidez: 'Reserva · Fundo de Liquidez',
  fundo_frota: 'Conta Blindada · Frota',
  bt: 'Bilhete do Tesouro (BT)',
  ot_nr: 'Obrigação do Tesouro (OT-NR Kz)',
  ot_tx_usd: 'Obrigação Indexada USD (OT-TX)',
  fundo_imobiliario: 'Fundo Imobiliário (CMC)',
};

export const USD_CATEGORY_LABELS: Record<UsdAssetCategory, string> = {
  etf_irlanda_acum: 'ETF Irlanda Acumulação (15% IR)',
  etf_irlanda_renda: 'ETF Irlanda Dividendos (15% IR)',
  etf_irlanda_tbills: 'ETF Irlanda T-Bills EUA (0% IR)',
  acao_eua_direta: 'Ação/REIT EUA Direto (30% IR + Estate Tax)',
};

export const LEDGER_CATEGORY_LABELS: Record<LedgerCategory, string> = {
  salario_aporte: 'Aporte do Salário',
  frota_receita: 'Receita Semanal Frota (Auto 50/50)',
  negocio_receita: 'Lucro Negócio Paralelo',
  manutencao_frota: 'Manutenção / Seguro Frota',
  aporte_bodiva: 'Aplicação BODIVA / Fundo Kz',
  remessa_usd: 'Remessa SWIFT → IBKR (USD)',
  dividendo_juro: 'Dividendo / Cupom Recebido',
};

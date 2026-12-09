# Kwanza Wealth OS · Plano 3 Motores (Angola Kz + Dólar IBKR)

Aplicação web mobile-first (pronta para **Vercel** e para instalar no ecrã inicial do telemóvel) + planilha Excel dinâmica (`.xlsx`) para gerir o plano patrimonial de **1.500.000 Kz/mês (750k Kz de aporte)** rumo a **2M–3M Kz/mês em renda passiva**.

## O que está incluído

1. **Aplicação Web Mobile (React + TypeScript + Vite)**
   - **Início (Dashboard):** progresso em tempo real até a meta de 2M–3M Kz/mês, alertas automáticos da Reserva de Emergência (3M Kz), Lote SWIFT ideal e US Estate Tax (limite US$ 60k).
   - **Negócios (Motor 1):** gestão de **Frota (Carros/Motos)**, **Serviços/Freelance**, **Comércio/Importação** e **Imóveis/Quartos**, com calculadora semanal 50/50 da frota e matriz estratégica de quando usar cada negócio em Angola.
   - **Carteira (Motores 2 e 3):** **BODIVA & Fundos em Kz** (Fundo Liquidez, BT, OT-NR, OT-TX indexadas ao USD, Fundos Imobiliários CMC) + **Cofre Dólar na IBKR** (ETFs Irlandeses UCITS + calculadora de lote SWIFT).
   - **Simulador Interativo (12 anos):** teste aportes, número de carros, lucro de negócios paralelos e divisão Dólar vs. BODIVA.
   - **Lançamentos no Celular:** registe aportes e semanas da frota (com divisão automática 50% Conta Blindada + 50% Lucro Livre), faça **backup/restauro JSON** e **exporte Excel (`.xlsx`)** direto do telemóvel.

2. **Planilha Excel Master com Fórmulas Dinâmicas**
   - Gerada em `output/Plano_Patrimonial_Angola_USD_Kz.xlsx` (7 abas interligadas por fórmulas: `Dashboard`, `Orcamento_18M`, `Controle_Frota`, `Outros_Negocios`, `BODIVA_Fundos_Kz`, `Cofre_Dolar_IBKR`, `Projecao_12_Anos`).

## Como rodar localmente

```bash
npm install
npm run dev
```

Para testar e regenerar a planilha Excel:

```bash
npm test
npm run generate:excel
npm run build
```

## Como hospedar na Vercel (grátis) e usar no celular

### Opção 1 — Via GitHub (recomendado)
1. Crie um repositório no GitHub e envie os ficheiros desta pasta (`git init`, `git add .`, `git commit -m "feat: kwanza wealth os"`, `git push`).
2. Aceda a [vercel.com](https://vercel.com), clique em **Add New Project** e importe o repositório.
3. A Vercel deteta **Vite** automaticamente (`npm run build` → pasta `dist`) e publica o link HTTPS em ~30 segundos.

### Opção 2 — Direto pelo terminal
```bash
npx vercel --prod
```

### Instalar como app no telemóvel (PWA)
- **iPhone (Safari):** abra o link da Vercel → toque em **Partilhar** → **Adicionar ao ecrã principal**.
- **Android (Chrome):** abra o link da Vercel → menu `⋮` → **Instalar aplicação** / **Adicionar ao ecrã inicial**.

> **Privacidade:** os dados ficam guardados localmente no navegador do seu telemóvel (`localStorage`). Use o botão **Guardar Backup JSON** na aba **Lançar** periodicamente para manter uma cópia segura.

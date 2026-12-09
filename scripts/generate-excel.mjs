import ExcelJS from 'exceljs';
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('output');
const OUT_FILE = path.join(OUT_DIR, 'Plano_Patrimonial_Angola_USD_Kz.xlsx');

const KZ_FMT = '#,##0 "Kz"';
const USD_FMT = '"US$" #,##0.00';
const USD_INT_FMT = '"US$" #,##0';
const PCT_FMT = '0.0%';

const COLORS = {
  navy: 'FF0F172A',
  emerald: 'FF047857',
  emeraldSoft: 'FFD1FAE5',
  gold: 'FFB45309',
  goldSoft: 'FFFEF3C7',
  blue: 'FF1D4ED8',
  blueSoft: 'FFDBEAFE',
  slate: 'FFF1F5F9',
  border: 'FFCBD5E1',
  inputBg: 'FFEFF6FF',
  inputText: 'FF1E3A8A',
  white: 'FFFFFFFF',
};

function styleHeaderRow(row, bg = COLORS.navy) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: COLORS.white }, size: 10, name: 'Calibri' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: COLORS.border } },
      bottom: { style: 'medium', color: { argb: COLORS.navy } },
      left: { style: 'thin', color: { argb: COLORS.border } },
      right: { style: 'thin', color: { argb: COLORS.border } },
    };
  });
}

function styleBanner(ws, cellRange, text, bg = COLORS.emerald) {
  ws.mergeCells(cellRange);
  const first = cellRange.split(':')[0];
  const cell = ws.getCell(first);
  cell.value = text;
  cell.font = { bold: true, size: 13, color: { argb: COLORS.white }, name: 'Calibri' };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
  cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  const rowNum = Number(first.replace(/\D/g, ''));
  ws.getRow(rowNum).height = 30;
}

function styleInputCell(cell, numFmt) {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
  cell.font = { bold: true, color: { argb: COLORS.inputText }, size: 10, name: 'Calibri' };
  cell.border = {
    top: { style: 'thin', color: { argb: COLORS.blue } },
    bottom: { style: 'thin', color: { argb: COLORS.blue } },
    left: { style: 'thin', color: { argb: COLORS.blue } },
    right: { style: 'thin', color: { argb: COLORS.blue } },
  };
  if (numFmt) cell.numFmt = numFmt;
}

function styleDataCell(cell, numFmt, bold = false) {
  cell.font = { bold, size: 10, name: 'Calibri' };
  cell.border = {
    top: { style: 'thin', color: { argb: COLORS.border } },
    bottom: { style: 'thin', color: { argb: COLORS.border } },
    left: { style: 'thin', color: { argb: COLORS.border } },
    right: { style: 'thin', color: { argb: COLORS.border } },
  };
  if (numFmt) cell.numFmt = numFmt;
}

async function generateWorkbook() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Kwanza Wealth OS';
  wb.created = new Date();

  // =========================================================================
  // 1. DASHBOARD (Premissas + KPIs consolidados via fórmulas)
  // =========================================================================
  const wsDash = wb.addWorksheet('Dashboard', { views: [{ state: 'frozen', ySplit: 2 }] });
  wsDash.columns = [
    { width: 38 },
    { width: 22 },
    { width: 4 },
    { width: 38 },
    { width: 24 },
  ];

  styleBanner(wsDash, 'A1:E1', 'KWANZA WEALTH OS · PLANO 3 MOTORES (ANGOLA Kz + DÓLAR IBKR)', COLORS.navy);
  wsDash.getCell('A2').value = 'Células em AZUL são editáveis — todas as 7 abas recalculam automaticamente.';
  wsDash.getCell('A2').font = { italic: true, size: 9, color: { argb: COLORS.blue } };

  // Premissas (Left Side A4:B17)
  wsDash.getCell('A4').value = 'PREMISSAS DO PLANO (EDITÁVEL)';
  wsDash.getCell('B4').value = 'VALOR';
  styleHeaderRow(wsDash.getRow(4), COLORS.emerald);

  const inputs = [
    [5, 'Salário Mensal Líquido (Kz)', 1500000, KZ_FMT],
    [6, 'Aporte Mensal do Salário (50%)', 750000, KZ_FMT],
    [7, 'Câmbio Referência (Kz / US$)', 930, '#,##0.00'],
    [8, 'Meta Reserva de Emergência (Kz)', 3000000, KZ_FMT],
    [9, 'Meta Renda Passiva Mínima / mês', 2000000, KZ_FMT],
    [10, 'Meta Renda Passiva Máxima / mês', 3000000, KZ_FMT],
    [11, 'Meta de Carros na Frota (Motor 1)', 6, '#,##0'],
    [12, 'Custo por Carro Económico (Kz)', 10000000, KZ_FMT],
    [13, 'Lucro Líquido Real / Carro / mês', 235000, KZ_FMT],
    [14, 'Alocação Dólar IBKR (pós-frota)', 0.65, PCT_FMT],
    [15, 'Retorno Real BODIVA / Fundos (a.a.)', 0.04, PCT_FMT],
    [16, 'Retorno Real Dólar ETF Irlanda (a.a.)', 0.065, PCT_FMT],
    [17, 'Custo Remessa Agrupada + Spread', 0.025, PCT_FMT],
    [18, 'Tarifa Fixa SWIFT do Banco (US$)', 40, USD_FMT],
    [19, 'Lote Mínimo Ideal SWIFT (US$)', 3000, USD_INT_FMT],
  ];

  for (const [r, label, val, fmt] of inputs) {
    wsDash.getCell(`A${r}`).value = label;
    styleDataCell(wsDash.getCell(`A${r}`));
    wsDash.getCell(`B${r}`).value = val;
    styleInputCell(wsDash.getCell(`B${r}`), fmt);
  }

  // Resumo Executivo (Right Side D4:E19)
  wsDash.getCell('D4').value = 'PAINEL CONSOLIDADO ATUAL';
  wsDash.getCell('E4').value = 'RESULTADO';
  wsDash.getCell('D4').font = { bold: true, color: { argb: COLORS.white }, size: 10 };
  wsDash.getCell('E4').font = { bold: true, color: { argb: COLORS.white }, size: 10 };
  wsDash.getCell('D4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navy } };
  wsDash.getCell('E4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navy } };

  const kpis = [
    [5, 'Teto de Custo de Vida Mensal (Kz)', { formula: 'B5-B6' }, KZ_FMT, false],
    [6, 'Taxa de Poupança do Salário (%)', { formula: 'IF(B5>0,B6/B5,0)' }, PCT_FMT, false],
    [7, 'Total BODIVA & Fundos Kz', { formula: 'SUM(BODIVA_Fundos_Kz!D5:D16)' }, KZ_FMT, false],
    [8, 'Progresso Reserva de Emergência (%)', { formula: 'IF(B8>0,SUMIF(BODIVA_Fundos_Kz!B5:B16,"Reserva Liquidez",BODIVA_Fundos_Kz!D5:D16)/B8,0)' }, PCT_FMT, false],
    [9, 'Total Cofre Dólar IBKR (US$)', { formula: 'SUM(Cofre_Dolar_IBKR!F9:F18)' }, USD_FMT, false],
    [10, 'Total Cofre Dólar IBKR (em Kz)', { formula: 'E9*B7' }, KZ_FMT, false],
    [11, 'Total Ativos Financeiros (Kz)', { formula: 'E7+E10' }, KZ_FMT, true],
    [12, 'Lucro Líq. Mensal Outros Negócios', { formula: 'Outros_Negocios!G15' }, KZ_FMT, false],
    [13, 'Lucro Líq. Acumulado Frota (Planilha)', { formula: 'SUM(Controle_Frota!G5:G56)' }, KZ_FMT, false],
    [14, 'Renda Mensal BODIVA (Nominal pós-IAC)', { formula: 'SUM(BODIVA_Fundos_Kz!H5:H16)' }, KZ_FMT, false],
    [15, 'Potencial Renda Mensal USD (5% a.a.)', { formula: '(E10*0.05)/12' }, KZ_FMT, false],
    [16, 'Renda Passiva Financeira Atual (Mista)', { formula: 'E14+E15' }, KZ_FMT, true],
    [17, 'Progresso até Meta 2M Kz/mês (%)', { formula: 'IF(B9>0,E16/B9,0)' }, PCT_FMT, true],
    [18, 'Exposição US-Situs (Limite US$ 60k)', { formula: 'SUMIF(Cofre_Dolar_IBKR!I9:I18,"Sim",Cofre_Dolar_IBKR!F9:F18)' }, USD_FMT, false],
    [19, 'Status US Estate Tax (Herança EUA)', { formula: 'IF(E18>=60000,"ALERTA: > US$ 60K!","SEGURO (ETFs Irlanda)")' }, null, true],
  ];

  for (const [r, label, formulaObj, fmt, isBold] of kpis) {
    wsDash.getCell(`D${r}`).value = label;
    styleDataCell(wsDash.getCell(`D${r}`), null, isBold);
    wsDash.getCell(`E${r}`).value = formulaObj;
    styleDataCell(wsDash.getCell(`E${r}`), fmt, isBold);
    if (isBold) {
      wsDash.getCell(`E${r}`).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: COLORS.emeraldSoft },
      };
    }
  }

  // Resumo da Projeção 12 Anos direto no Dashboard (A21:E28)
  styleBanner(wsDash, 'A21:E21', 'RESUMO DA PROJEÇÃO AUTOMÁTICA (PUXADO DA ABA PROJECAO_12_ANOS)', COLORS.blue);
  wsDash.getRow(22).values = [
    'Marco Temporal',
    'Carros Ativos',
    'Cofre USD',
    'Só Div/Juros (Misto/mês)',
    'Total Fora Salário (REAL/mês)',
  ];
  styleHeaderRow(wsDash.getRow(22), COLORS.navy);
  const keyYears = [1, 3, 5, 7, 10, 12];
  keyYears.forEach((yr, idx) => {
    const r = 23 + idx;
    const projRow = 4 + yr * 12;
    wsDash.getCell(`A${r}`).value = `Ano ${yr} (Mês ${yr * 12})`;
    wsDash.getCell(`B${r}`).value = { formula: `Projecao_12_Anos!C${projRow}` };
    wsDash.getCell(`C${r}`).value = { formula: `Projecao_12_Anos!H${projRow}` };
    wsDash.getCell(`D${r}`).value = { formula: `Projecao_12_Anos!J${projRow}` };
    wsDash.getCell(`E${r}`).value = { formula: `Projecao_12_Anos!K${projRow}` };
    styleDataCell(wsDash.getCell(`A${r}`), null, yr >= 10);
    styleDataCell(wsDash.getCell(`B${r}`), '#,##0', yr >= 10);
    styleDataCell(wsDash.getCell(`C${r}`), USD_INT_FMT, yr >= 10);
    styleDataCell(wsDash.getCell(`D${r}`), KZ_FMT, yr >= 10);
    styleDataCell(wsDash.getCell(`E${r}`), KZ_FMT, yr >= 10);
  });

  // =========================================================================
  // 2. ORÇAMENTO & PRIMEIROS 18 MESES (Fórmulas dinâmicas até Carro #1)
  // =========================================================================
  const ws18 = wb.addWorksheet('Orcamento_18M', { views: [{ state: 'frozen', ySplit: 4 }] });
  ws18.columns = [
    { width: 10 },
    { width: 18 },
    { width: 18 },
    { width: 16 },
    { width: 20 },
    { width: 20 },
    { width: 38 },
  ];
  styleBanner(ws18, 'A1:G1', 'FASE 1 & 2 · EXECUÇÃO DOS PRIMEIROS 18 MESES (RESERVA 3M + COMPRA CARRO #1)', COLORS.emerald);
  ws18.getCell('A2').value = 'Salário: 1.500.000 Kz | Teto Vida: 750.000 Kz | Aporte Dia 1: 750.000 Kz em BT / Fundo de Liquidez BODIVA';
  ws18.getCell('A2').font = { italic: true, size: 9 };

  ws18.getRow(4).values = [
    'Mês',
    'Aporte Salário',
    'Saldo Anterior',
    'Juro Real Est.',
    'Compra Carro?',
    'Saldo Final BODIVA',
    'Marco / Ação do Mês',
  ];
  styleHeaderRow(ws18.getRow(4));

  for (let m = 1; m <= 18; m++) {
    const r = 4 + m;
    const prevSaldo = m === 1 ? '0' : `F${r - 1}`;
    ws18.getCell(`A${r}`).value = m;
    ws18.getCell(`B${r}`).value = { formula: 'Dashboard!$B$6' };
    ws18.getCell(`C${r}`).value = { formula: prevSaldo };
    ws18.getCell(`D${r}`).value = { formula: `C${r}*((1+Dashboard!$B$15)^(1/12)-1)` };
    ws18.getCell(`E${r}`).value = {
      formula: `IF(AND(SUM($E$5:E${r - 1})=0,(C${r}+D${r}+B${r}-Dashboard!$B$8)>=Dashboard!$B$12),Dashboard!$B$12,0)`,
    };
    ws18.getCell(`F${r}`).value = { formula: `C${r}+D${r}+B${r}-E${r}` };
    ws18.getCell(`G${r}`).value = {
      formula: `IF(E${r}>0,"COMPRA CARRO #1 À VISTA! (Reserva 3M intacta)",IF(AND(F${r}>=Dashboard!$B$8,C${r}<Dashboard!$B$8),"RESERVA DE EMERGÊNCIA 3M COMPLETA!",IF(F${r}<Dashboard!$B$8,"Acumular Reserva em Fundo Liquidez","Acumular em BT 182d p/ Carro #1")))`,
    };
    // Avoid circular ref on row 5 E5 by setting E5 directly
    if (m === 1) {
      ws18.getCell(`E${r}`).value = 0;
    }

    styleDataCell(ws18.getCell(`A${r}`), '#,##0', true);
    styleDataCell(ws18.getCell(`B${r}`), KZ_FMT);
    styleDataCell(ws18.getCell(`C${r}`), KZ_FMT);
    styleDataCell(ws18.getCell(`D${r}`), KZ_FMT);
    styleDataCell(ws18.getCell(`E${r}`), KZ_FMT, true);
    styleDataCell(ws18.getCell(`F${r}`), KZ_FMT, true);
    styleDataCell(ws18.getCell(`G${r}`));
  }

  // =========================================================================
  // 3. CONTROLE SEMANAL DA FROTA (Auto-split 50% Blindado / 50% Lucro Livre)
  // =========================================================================
  const wsFrota = wb.addWorksheet('Controle_Frota', { views: [{ state: 'frozen', ySplit: 4 }] });
  wsFrota.columns = [
    { width: 13 },
    { width: 18 },
    { width: 18 },
    { width: 16 },
    { width: 16 },
    { width: 18 },
    { width: 20 },
    { width: 20 },
    { width: 28 },
  ];
  styleBanner(wsFrota, 'A1:I1', 'MOTOR 1 · CONTROLO SEMANAL DA FROTA (REGRA OBRIGATÓRIA 50% BLINDADO / 50% LUCRO)', COLORS.gold);
  wsFrota.getCell('A2').value = 'Preencha apenas Data, Veículo e Receita Bruta Semanal (azul). A planilha separa automaticamente Manutenção (18%), Seguro/GPS (12%), Reposição (20%) e Lucro Livre (50%).';
  wsFrota.getCell('A2').font = { italic: true, size: 9 };

  wsFrota.getRow(4).values = [
    'Data',
    'Veículo / Motorista',
    'Bruto Semanal (Kz)',
    'Manutenção (18%)',
    'Seguro/GPS (12%)',
    'Reposição (20%)',
    'Lucro Livre (50%)',
    'Total Blindado (50%)',
    'Observações / Km',
  ];
  styleHeaderRow(wsFrota.getRow(4));

  const sampleWeeks = [
    ['2028-05-07', 'Carro #1 · Exemplo', 125000, 'Semana exemplo (pode editar/apagar)'],
    ['2028-05-14', 'Carro #1 · Exemplo', 125000, 'Revisão óleo ok'],
    ['2028-05-21', 'Carro #1 · Exemplo', 125000, 'GPS ativo'],
    ['2028-05-28', 'Carro #1 · Exemplo', 125000, 'Fecho mês 1 (500k bruto -> 250k lucro)'],
  ];

  for (let i = 0; i < 52; i++) {
    const r = 5 + i;
    const sample = sampleWeeks[i];
    wsFrota.getCell(`A${r}`).value = sample ? sample[0] : '';
    wsFrota.getCell(`B${r}`).value = sample ? sample[1] : '';
    wsFrota.getCell(`C${r}`).value = sample ? sample[2] : 0;
    wsFrota.getCell(`D${r}`).value = { formula: `C${r}*0.18` };
    wsFrota.getCell(`E${r}`).value = { formula: `C${r}*0.12` };
    wsFrota.getCell(`F${r}`).value = { formula: `C${r}*0.20` };
    wsFrota.getCell(`G${r}`).value = { formula: `C${r}*0.50` };
    wsFrota.getCell(`H${r}`).value = { formula: `D${r}+E${r}+F${r}` };
    wsFrota.getCell(`I${r}`).value = sample ? sample[3] : '';

    styleInputCell(wsFrota.getCell(`A${r}`));
    styleInputCell(wsFrota.getCell(`B${r}`));
    styleInputCell(wsFrota.getCell(`C${r}`), KZ_FMT);
    styleDataCell(wsFrota.getCell(`D${r}`), KZ_FMT);
    styleDataCell(wsFrota.getCell(`E${r}`), KZ_FMT);
    styleDataCell(wsFrota.getCell(`F${r}`), KZ_FMT);
    styleDataCell(wsFrota.getCell(`G${r}`), KZ_FMT, true);
    styleDataCell(wsFrota.getCell(`H${r}`), KZ_FMT, true);
    styleDataCell(wsFrota.getCell(`I${r}`));
  }

  wsFrota.getCell('B57').value = 'TOTAL ANUAL';
  styleDataCell(wsFrota.getCell('B57'), null, true);
  for (const col of ['C', 'D', 'E', 'F', 'G', 'H']) {
    wsFrota.getCell(`${col}57`).value = { formula: `SUM(${col}5:${col}56)` };
    styleDataCell(wsFrota.getCell(`${col}57`), KZ_FMT, true);
    wsFrota.getCell(`${col}57`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldSoft } };
  }

  // =========================================================================
  // 4. OUTROS NEGÓCIOS PARALELOS (Comércio/Importação, Imóveis/Quartos, Serviços)
  // =========================================================================
  const wsOutros = wb.addWorksheet('Outros_Negocios', { views: [{ state: 'frozen', ySplit: 4 }] });
  wsOutros.columns = [
    { width: 28 },
    { width: 24 },
    { width: 12 },
    { width: 18 },
    { width: 18 },
    { width: 16 },
    { width: 20 },
    { width: 16 },
    { width: 34 },
  ];
  styleBanner(wsOutros, 'A1:I1', 'MOTOR 1B · OUTROS NEGÓCIOS PARALELOS EM ANGOLA (SERVIÇOS · COMÉRCIO · IMÓVEIS)', COLORS.gold);
  wsOutros.getCell('A2').value = 'Use estes blocos para comparar e acompanhar Comércio/Importação, Imóveis/Quartos e Serviços. Altere Estado para "Ativo" para somar ao Dashboard.';
  wsOutros.getCell('A2').font = { italic: true, size: 9 };

  wsOutros.getRow(4).values = [
    'Negócio / Unidade',
    'Categoria',
    'Estado',
    'Capital Investido',
    'Receita Bruta/mês',
    'Custos/Provisão %',
    'Lucro Líquido/mês',
    'Retorno Anual (%)',
    'Fase Recomendada no Plano',
  ];
  styleHeaderRow(wsOutros.getRow(4));

  const extraBiz = [
    ['Serviços / Consultoria (Kz/USD)', 'Serviços / Freelance', 'Planeado', 250000, 400000, 0.20, 'Meses 1–12 (capital zero, margem 80%)'],
    ['Importação / Revenda Giro Rápido', 'Comércio / Importação', 'Planeado', 3000000, 1500000, 0.75, 'Meses 6–36 (exige giro e venda ativa)'],
    ['4 Quartos / Anexos p/ Aluguer', 'Imóveis / Quartos', 'Planeado', 18000000, 320000, 0.18, 'Anos 5–10 (substitui frota; não deprecia)'],
    ['Linha Livre #1', 'Serviços / Freelance', 'Planeado', 0, 0, 0.20, 'Adicione aqui seu negócio real'],
    ['Linha Livre #2', 'Comércio / Importação', 'Planeado', 0, 0, 0.70, 'Adicione aqui seu negócio real'],
    ['Linha Livre #3', 'Imóveis / Quartos', 'Planeado', 0, 0, 0.18, 'Adicione aqui seu negócio real'],
    ['Linha Livre #4', 'Comércio / Importação', 'Planeado', 0, 0, 0.70, 'Adicione aqui seu negócio real'],
    ['Linha Livre #5', 'Imóveis / Quartos', 'Planeado', 0, 0, 0.18, 'Adicione aqui seu negócio real'],
    ['Linha Livre #6', 'Serviços / Freelance', 'Planeado', 0, 0, 0.15, 'Adicione aqui seu negócio real'],
    ['Linha Livre #7', 'Outro Negócio Local', 'Planeado', 0, 0, 0.30, 'Adicione aqui seu negócio real'],
  ];

  extraBiz.forEach((item, idx) => {
    const r = 5 + idx;
    wsOutros.getCell(`A${r}`).value = item[0];
    wsOutros.getCell(`B${r}`).value = item[1];
    wsOutros.getCell(`C${r}`).value = item[2];
    wsOutros.getCell(`D${r}`).value = item[3];
    wsOutros.getCell(`E${r}`).value = item[4];
    wsOutros.getCell(`F${r}`).value = item[5];
    wsOutros.getCell(`G${r}`).value = { formula: `E${r}*(1-F${r})` };
    wsOutros.getCell(`H${r}`).value = { formula: `IF(D${r}>0,(G${r}*12)/D${r},0)` };
    wsOutros.getCell(`I${r}`).value = item[6];

    styleInputCell(wsOutros.getCell(`A${r}`));
    styleDataCell(wsOutros.getCell(`B${r}`));
    styleInputCell(wsOutros.getCell(`C${r}`));
    styleInputCell(wsOutros.getCell(`D${r}`), KZ_FMT);
    styleInputCell(wsOutros.getCell(`E${r}`), KZ_FMT);
    styleInputCell(wsOutros.getCell(`F${r}`), PCT_FMT);
    styleDataCell(wsOutros.getCell(`G${r}`), KZ_FMT, true);
    styleDataCell(wsOutros.getCell(`H${r}`), PCT_FMT);
    styleDataCell(wsOutros.getCell(`I${r}`));
  });

  wsOutros.getCell('F15').value = 'TOTAL ATIVOS / MÊS:';
  styleDataCell(wsOutros.getCell('F15'), null, true);
  wsOutros.getCell('G15').value = { formula: 'SUMIF(C5:C14,"Ativo",G5:G14)' };
  styleDataCell(wsOutros.getCell('G15'), KZ_FMT, true);
  wsOutros.getCell('G15').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldSoft } };

  // =========================================================================
  // 5. BODIVA & FUNDOS EM KWANZAS (Motor 2)
  // =========================================================================
  const wsBod = wb.addWorksheet('BODIVA_Fundos_Kz', { views: [{ state: 'frozen', ySplit: 4 }] });
  wsBod.columns = [
    { width: 34 },
    { width: 22 },
    { width: 24 },
    { width: 20 },
    { width: 16 },
    { width: 14 },
    { width: 16 },
    { width: 20 },
  ];
  styleBanner(wsBod, 'A1:H1', 'MOTOR 2 · BASE EM KWANZAS (BODIVA · TÍTULOS DO TESOURO · FUNDOS CMC)', COLORS.emerald);

  wsBod.getRow(4).values = [
    'Ativo / Fundo',
    'Tipo',
    'Instituição / SGOIC',
    'Saldo Atual (Kz)',
    'Taxa Bruta a.a.',
    'IAC (%)',
    'Taxa Líquida',
    'Renda Mensal Líq.',
  ];
  styleHeaderRow(wsBod.getRow(4));

  const bodRows = [
    ['Fundo Liquidez · Reserva Emergência', 'Reserva Liquidez', 'BFA / BAI Gestão', 750000, 0.155, 0.10],
    ['Bilhetes do Tesouro (BT 182d)', 'BT', 'BODIVA', 0, 0.175, 0.10],
    ['Conta Blindada · Manutenção Frota', 'Fundo Frota', 'Fundo Liquidez CMC', 0, 0.155, 0.10],
    ['Obrigações do Tesouro Kz (OT-NR)', 'OT-NR', 'BODIVA', 0, 0.185, 0.10],
    ['Obrigações Indexadas USD (OT-TX)', 'OT-TX USD', 'BODIVA', 0, 0.070, 0.10],
    ['Fundo Imobiliário Angola (CMC)', 'Fundo Imobiliário', 'SGOIC Licenciada', 0, 0.140, 0.10],
  ];

  bodRows.forEach((b, idx) => {
    const r = 5 + idx;
    wsBod.getCell(`A${r}`).value = b[0];
    wsBod.getCell(`B${r}`).value = b[1];
    wsBod.getCell(`C${r}`).value = b[2];
    wsBod.getCell(`D${r}`).value = b[3];
    wsBod.getCell(`E${r}`).value = b[4];
    wsBod.getCell(`F${r}`).value = b[5];
    wsBod.getCell(`G${r}`).value = { formula: `E${r}*(1-F${r})` };
    wsBod.getCell(`H${r}`).value = { formula: `(D${r}*G${r})/12` };

    styleDataCell(wsBod.getCell(`A${r}`));
    styleDataCell(wsBod.getCell(`B${r}`));
    styleDataCell(wsBod.getCell(`C${r}`));
    styleInputCell(wsBod.getCell(`D${r}`), KZ_FMT);
    styleInputCell(wsBod.getCell(`E${r}`), PCT_FMT);
    styleInputCell(wsBod.getCell(`F${r}`), PCT_FMT);
    styleDataCell(wsBod.getCell(`G${r}`), PCT_FMT);
    styleDataCell(wsBod.getCell(`H${r}`), KZ_FMT, true);
  });

  wsBod.getCell('C17').value = 'TOTAL BODIVA / FUNDOS:';
  styleDataCell(wsBod.getCell('C17'), null, true);
  wsBod.getCell('D17').value = { formula: 'SUM(D5:D16)' };
  wsBod.getCell('H17').value = { formula: 'SUM(H5:H16)' };
  styleDataCell(wsBod.getCell('D17'), KZ_FMT, true);
  styleDataCell(wsBod.getCell('H17'), KZ_FMT, true);

  // =========================================================================
  // 6. COFRE DÓLAR IBKR + CALCULADORA DE LOTE SWIFT (Motor 3)
  // =========================================================================
  const wsUsd = wb.addWorksheet('Cofre_Dolar_IBKR', { views: [{ state: 'frozen', ySplit: 8 }] });
  wsUsd.columns = [
    { width: 12 },
    { width: 34 },
    { width: 22 },
    { width: 12 },
    { width: 16 },
    { width: 18 },
    { width: 20 },
    { width: 14 },
    { width: 14 },
  ];
  styleBanner(wsUsd, 'A1:I1', 'MOTOR 3 · COFRE EM DÓLAR (IBKR · ETFs IRLANDESES UCITS + CONTROLO SWIFT)', COLORS.blue);

  // SWIFT Calculator block (rows 3-6)
  wsUsd.getCell('A3').value = 'LOTE SWIFT ACUMULADO (Kz):';
  wsUsd.getCell('B3').value = 0;
  styleInputCell(wsUsd.getCell('B3'), KZ_FMT);
  wsUsd.getCell('C3').value = 'Equivalente USD:';
  wsUsd.getCell('D3').value = { formula: 'B3/Dashboard!B7' };
  styleDataCell(wsUsd.getCell('D3'), USD_FMT, true);
  wsUsd.getCell('E3').value = 'Taxa Efetiva SWIFT:';
  wsUsd.getCell('F3').value = { formula: 'IF(D3>0,Dashboard!B18/D3,0)' };
  styleDataCell(wsUsd.getCell('F3'), PCT_FMT, true);
  wsUsd.getCell('G3').value = 'DECISÃO SWIFT:';
  wsUsd.getCell('H3').value = {
    formula: 'IF(D3>=Dashboard!B19,"ENVIAR SWIFT (<1,5%)","ACUMULAR MAIS")',
  };
  styleDataCell(wsUsd.getCell('H3'), null, true);
  wsUsd.getCell('H3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.goldSoft } };

  wsUsd.getRow(8).values = [
    'Ticker',
    'Ativo (IBKR)',
    'Categoria',
    'Cotas',
    'Preço Atual (US$)',
    'Valor Total (US$)',
    'Valor Total (Kz)',
    'IR EUA (%)',
    'US-Situs?',
  ];
  styleHeaderRow(wsUsd.getRow(8), COLORS.blue);

  const usdRows = [
    ['CSPX', 'iShares Core S&P 500 UCITS (Irlanda)', 'ETF Irlanda Acum.', 0, 780, 0.15, 'Não'],
    ['VWRA', 'Vanguard FTSE All-World UCITS (Irlanda)', 'ETF Irlanda Acum.', 0, 145, 0.15, 'Não'],
    ['IB01', 'iShares $ Treasury 0-1yr UCITS (Irlanda)', 'ETF Irlanda T-Bills', 0, 112, 0.00, 'Não'],
    ['VHYL', 'Vanguard FTSE High Div UCITS (Irlanda)', 'ETF Irlanda Renda', 0, 70, 0.15, 'Não'],
  ];

  usdRows.forEach((u, idx) => {
    const r = 9 + idx;
    wsUsd.getCell(`A${r}`).value = u[0];
    wsUsd.getCell(`B${r}`).value = u[1];
    wsUsd.getCell(`C${r}`).value = u[2];
    wsUsd.getCell(`D${r}`).value = u[3];
    wsUsd.getCell(`E${r}`).value = u[4];
    wsUsd.getCell(`F${r}`).value = { formula: `D${r}*E${r}` };
    wsUsd.getCell(`G${r}`).value = { formula: `F${r}*Dashboard!$B$7` };
    wsUsd.getCell(`H${r}`).value = u[5];
    wsUsd.getCell(`I${r}`).value = u[6];

    styleInputCell(wsUsd.getCell(`A${r}`));
    styleDataCell(wsUsd.getCell(`B${r}`));
    styleDataCell(wsUsd.getCell(`C${r}`));
    styleInputCell(wsUsd.getCell(`D${r}`), '#,##0.00');
    styleInputCell(wsUsd.getCell(`E${r}`), USD_FMT);
    styleDataCell(wsUsd.getCell(`F${r}`), USD_FMT, true);
    styleDataCell(wsUsd.getCell(`G${r}`), KZ_FMT, true);
    styleDataCell(wsUsd.getCell(`H${r}`), PCT_FMT);
    styleDataCell(wsUsd.getCell(`I${r}`));
  });

  wsUsd.getCell('E19').value = 'TOTAL IBKR:';
  styleDataCell(wsUsd.getCell('E19'), null, true);
  wsUsd.getCell('F19').value = { formula: 'SUM(F9:F18)' };
  wsUsd.getCell('G19').value = { formula: 'SUM(G9:G18)' };
  styleDataCell(wsUsd.getCell('F19'), USD_FMT, true);
  styleDataCell(wsUsd.getCell('G19'), KZ_FMT, true);

  // =========================================================================
  // 7. PROJEÇÃO 12 ANOS (144 MESES DINÂMICOS LIGADOS AO DASHBOARD!)
  // =========================================================================
  const wsProj = wb.addWorksheet('Projecao_12_Anos', { views: [{ state: 'frozen', ySplit: 4 }] });
  wsProj.columns = [
    { width: 8 },
    { width: 8 },
    { width: 10 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
    { width: 20 },
    { width: 20 },
    { width: 20 },
    { width: 22 },
  ];
  styleBanner(wsProj, 'A1:K1', 'SIMULADOR DINÂMICO DE 12 ANOS (144 MESES · LIGADO ÀS PREMISSAS DO DASHBOARD)', COLORS.navy);
  wsProj.getCell('A2').value = 'Mude Salário, Aporte, Carros ou Câmbio no Dashboard e toda esta projeção de 12 anos recalcula automaticamente.';
  wsProj.getCell('A2').font = { italic: true, size: 9 };

  wsProj.getRow(4).values = [
    'Mês',
    'Ano',
    'Carros',
    'Entrada Total/mês',
    'Compra Carro',
    'Saldo BODIVA (Kz)',
    'Cofre USD (Kz)',
    'Cofre USD (US$)',
    'Só Div/Juros (REAL)',
    'Só Div/Juros (Misto)',
    'TOTAL Fora Salário (REAL)',
  ];
  styleHeaderRow(wsProj.getRow(4));

  for (let m = 1; m <= 144; m++) {
    const r = 4 + m;
    const prevCar = m === 1 ? '0' : `C${r - 1}`;
    const prevBod = m === 1 ? '0' : `F${r - 1}`;
    const prevUsd = m === 1 ? '0' : `G${r - 1}`;

    wsProj.getCell(`A${r}`).value = m;
    wsProj.getCell(`B${r}`).value = { formula: `ROUNDUP(A${r}/12,0)` };
    // Entrada mensal = Aporte Salário + Frota anterior * lucro/carro + Outros negócios ativos
    wsProj.getCell(`D${r}`).value = {
      formula: `Dashboard!$B$6+(${prevCar}*Dashboard!$B$13)+Outros_Negocios!$G$15`,
    };
    // Compra carro? Se carros < meta e (prevBod*(1+rBod)+D - Reserva) >= custoCarro
    const bodBeforeBuy = `(${prevBod}*(1+(1+Dashboard!$B$15)^(1/12)-1)+D${r})`;
    wsProj.getCell(`E${r}`).value = {
      formula: `IF(AND(${prevCar}<Dashboard!$B$11,(${bodBeforeBuy}-Dashboard!$B$8)>=Dashboard!$B$12),Dashboard!$B$12,0)`,
    };
    wsProj.getCell(`C${r}`).value = { formula: `${prevCar}+IF(E${r}>0,1,0)` };
    // Saldo BODIVA
    wsProj.getCell(`F${r}`).value = {
      formula: `IF(${prevCar}<Dashboard!$B$11,${bodBeforeBuy}-E${r},${prevBod}*(1+(1+Dashboard!$B$15)^(1/12)-1)+D${r}*(1-Dashboard!$B$14))`,
    };
    // Saldo USD em Kz
    wsProj.getCell(`G${r}`).value = {
      formula: `IF(${prevCar}<Dashboard!$B$11,${prevUsd}*(1+(1+Dashboard!$B$16)^(1/12)-1),${prevUsd}*(1+(1+Dashboard!$B$16)^(1/12)-1)+D${r}*Dashboard!$B$14*(1-Dashboard!$B$17))`,
    };
    wsProj.getCell(`H${r}`).value = { formula: `G${r}/Dashboard!$B$7` };
    wsProj.getCell(`I${r}`).value = { formula: `(G${r}*0.05+F${r}*0.06)/12` };
    wsProj.getCell(`J${r}`).value = { formula: `(G${r}*0.05+F${r}*0.16)/12` };
    wsProj.getCell(`K${r}`).value = { formula: `(C${r}*Dashboard!$B$13)+Outros_Negocios!$G$15+I${r}` };

    const isYearMark = m % 12 === 0;
    styleDataCell(wsProj.getCell(`A${r}`), '#,##0', isYearMark);
    styleDataCell(wsProj.getCell(`B${r}`), '#,##0', isYearMark);
    styleDataCell(wsProj.getCell(`C${r}`), '#,##0', isYearMark);
    styleDataCell(wsProj.getCell(`D${r}`), KZ_FMT, isYearMark);
    styleDataCell(wsProj.getCell(`E${r}`), KZ_FMT, isYearMark);
    styleDataCell(wsProj.getCell(`F${r}`), KZ_FMT, isYearMark);
    styleDataCell(wsProj.getCell(`G${r}`), KZ_FMT, isYearMark);
    styleDataCell(wsProj.getCell(`H${r}`), USD_INT_FMT, isYearMark);
    styleDataCell(wsProj.getCell(`I${r}`), KZ_FMT, isYearMark);
    styleDataCell(wsProj.getCell(`J${r}`), KZ_FMT, isYearMark);
    styleDataCell(wsProj.getCell(`K${r}`), KZ_FMT, isYearMark);

    if (isYearMark) {
      wsProj.getRow(r).eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.emeraldSoft } };
      });
    }
  }

  await wb.xlsx.writeFile(OUT_FILE);
  console.log(`Excel gerado com sucesso: ${OUT_FILE}`);
}

generateWorkbook().catch((err) => {
  console.error(err);
  process.exit(1);
});

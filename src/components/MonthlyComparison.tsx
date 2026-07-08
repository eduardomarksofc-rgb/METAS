import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Vendedor, Recebimento, Meta, MetaGeral } from '../types';
import { formatCurrency, formatMonth, formatMonthFull } from '../utils';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Cell, 
  PieChart, 
  Pie,
} from 'recharts';
import { 
  BarChart3, 
  PieChart as PieIcon, 
  Target, 
  Calendar,
  Wallet,
  Coins,
  TrendingUp,
  Award,
  Zap,
  Sparkles,
  Smartphone,
  Building2,
  Activity,
  Layers,
  ChevronRight,
  TrendingDown,
  Info,
  Flame,
  ArrowUpRight,
  Tv
} from 'lucide-react';

interface MonthlyComparisonProps {
  vendedores: Vendedor[];
  recebimentos: Recebimento[];
  metas: Meta[];
  metasGerais: MetaGeral[];
  mesSelecionado: string;
}

// Preset custom gradients identifiers
const FATURAMENTO_GRADIENT = "url(#faturamentoGradient)";
const RECEBIMENTO_GRADIENT = "url(#recebimentoGradient)";
const META_GRADIENT = "url(#metaGradient)";

// Custom iOS Segmented Control component
function SegmentedControl<T extends string>({
  options,
  selected,
  onChange,
  getLabel,
  getIcon
}: {
  options: T[];
  selected: T;
  onChange: (val: T) => void;
  getLabel: (val: T) => string;
  getIcon?: (val: T) => React.ReactNode;
}) {
  return (
    <div id="ios-segmented-comparison" className="relative flex p-1 bg-slate-100/90 rounded-xl border border-slate-200/40 w-full select-none shadow-3xs">
      {options.map((option) => {
        const isSelected = selected === option;
        return (
          <button
            key={option}
            id={`tab-btn-${option}`}
            type="button"
            onClick={() => onChange(option)}
            className="relative flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold transition-all rounded-lg focus:outline-hidden cursor-pointer z-10 text-slate-500 hover:text-slate-800"
          >
            {isSelected && (
              <motion.div
                layoutId="segmented-active-comparison-pill"
                className="absolute inset-0 bg-white rounded-lg shadow-sm border border-slate-200/20"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-20 flex items-center gap-1.5">
              {getIcon && getIcon(option)}
              <span className={isSelected ? 'text-slate-900 font-black' : ''}>{getLabel(option)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function MonthlyComparison({
  vendedores,
  recebimentos,
  metas,
  metasGerais,
  mesSelecionado
}: MonthlyComparisonProps) {

  // Selected Focus within page
  const [activeFocus, setActiveFocus] = useState<'geral' | 'equipe' | 'canais'>('geral');

  // 1. Data for Monthly Trend: Grouped by Month
  const dataConsolidadaMensal = useMemo(() => {
    const meses = new Set<string>();
    metas.forEach(m => meses.add(m.mes));
    recebimentos.forEach(r => meses.add(r.data.substring(0, 7)));

    const mesesOrdenados = Array.from(meses).sort((a, b) => a.localeCompare(b));

    return mesesOrdenados.map(mes => {
      const mVal = metas
        .filter(m => m.mes === mes)
        .reduce((sum, m) => sum + m.valorMeta, 0);

      const vVal = metas
        .filter(m => m.mes === mes)
        .reduce((sum, m) => sum + m.valorRealizado, 0);

      const rVal = recebimentos
        .filter(r => r.data.startsWith(mes))
        .reduce((sum, r) => sum + r.valor, 0);

      return {
        mesRaw: mes,
        mesFormatado: formatMonth(mes),
        "Faturamento": vVal,
        "Recebimentos": rVal,
        "Metas": mVal
      };
    });
  }, [recebimentos, metas]);

  // Data for Caixa and Cartao trend: Grouped by Month
  const dataCaixaCartaoTrend = useMemo(() => {
    const meses = new Set<string>();
    metasGerais.forEach(mg => meses.add(mg.mes));
    metas.forEach(m => meses.add(m.mes));

    const mesesOrdenados = Array.from(meses).sort((a, b) => a.localeCompare(b));

    return mesesOrdenados.map(mes => {
      const foundMG = metasGerais.find(mg => mg.mes === mes);
      const caixa = foundMG?.entradasCaixaRealizado || 0;
      const cartao = foundMG?.recebimentosCartaoRealizado || 0;

      return {
        mesRaw: mes,
        mesFormatado: formatMonth(mes),
        "Dinheiro Caixa": caixa,
        "Recebimento Cartão": cartao,
        "Total Entradas": caixa + cartao
      };
    });
  }, [metasGerais, metas]);

  // Helper: Consolidate sellers
  const consolidatedSellers = useMemo(() => {
    const map = new Map<string, { nome: string; ids: string[]; cor: string; canal: 'Físico' | 'Online' }>();
    vendedores.forEach(v => {
      const key = v.nome.trim();
      if (!map.has(key)) {
        map.set(key, { nome: v.nome, ids: [v.id], cor: v.cor, canal: v.canal || 'Físico' });
      } else {
        map.get(key)!.ids.push(v.id);
      }
    });
    return Array.from(map.values());
  }, [vendedores]);

  // Process and compute sellers for the selected month
  const displayedSellersData = useMemo(() => {
    return consolidatedSellers.map(v => {
      let totalMeta = 0;
      let totalRealizado = 0;
      let totalAVista = 0;
      let totalCrediario = 0;

      v.ids.forEach(id => {
        const metaObj = metas.find(m => m.vendedorId === id && m.mes === mesSelecionado);
        if (metaObj) {
          totalMeta += metaObj.valorMeta;
          totalRealizado += metaObj.valorRealizado;
          totalAVista += metaObj.valorAVista || 0;
          totalCrediario += metaObj.valorCrediario || 0;
        }
      });

      const pct = totalMeta > 0 ? (totalRealizado / totalMeta) * 100 : 0;

      return {
        nome: v.nome,
        cor: v.cor,
        canal: v.canal,
        metaVal: totalMeta,
        realizadoVal: totalRealizado,
        aVistaVal: totalAVista,
        crediarioVal: totalCrediario,
        pct
      };
    });
  }, [consolidatedSellers, metas, mesSelecionado]);

  // 2. Data for Seller share of sales (Pie Chart)
  const dataVendasPorVendedor = useMemo(() => {
    return displayedSellersData
      .map(item => ({
        name: item.nome,
        value: item.realizadoVal,
        color: item.cor
      }))
      .filter(item => item.value > 0);
  }, [displayedSellersData]);

  // 3. Data for Sales vs Goals by seller
  const dataMetasVendedores = useMemo(() => {
    return displayedSellersData.map(item => ({
      name: item.nome,
      "Vendido": item.realizadoVal,
      "Meta": item.metaVal,
      color: item.cor
    }));
  }, [displayedSellersData]);

  // General statistics calculations
  const statsMes = useMemo(() => {
    let faturamentoTotal = 0;
    let metasTotal = 0;
    let aVistaTotal = 0;
    let crediarioTotal = 0;

    displayedSellersData.forEach(item => {
      faturamentoTotal += item.realizadoVal;
      metasTotal += item.metaVal;
      aVistaTotal += item.aVistaVal;
      crediarioTotal += item.crediarioVal;
    });

    // General store meta
    const metaGeralObj = metasGerais.find(mg => mg.mes === mesSelecionado);
    const storeGoal = metaGeralObj?.vendasMeta || metasTotal || 15000;
    const progressPct = storeGoal > 0 ? (faturamentoTotal / storeGoal) * 100 : 0;
    
    // Remaining goal faturamento
    const remainingToGoal = Math.max(0, storeGoal - faturamentoTotal);

    // Dynamic MVP calculation
    let mvp = null;
    let maxVendido = -1;
    displayedSellersData.forEach(item => {
      if (item.realizadoVal > maxVendido && item.realizadoVal > 0) {
        maxVendido = item.realizadoVal;
        mvp = item;
      }
    });

    // Channel stats
    let fisicoVendas = 0;
    let onlineVendas = 0;
    displayedSellersData.forEach(item => {
      if (item.canal === 'Online') {
        onlineVendas += item.realizadoVal;
      } else {
        fisicoVendas += item.realizadoVal;
      }
    });
    const totalCanais = fisicoVendas + onlineVendas;

    return {
      faturamentoTotal,
      metasTotal,
      aVistaTotal,
      crediarioTotal,
      storeGoal,
      progressPct,
      remainingToGoal,
      mvp,
      fisicoVendas,
      onlineVendas,
      pctFisico: totalCanais > 0 ? (fisicoVendas / totalCanais) * 100 : 0,
      pctOnline: totalCanais > 0 ? (onlineVendas / totalCanais) * 100 : 0,
      metaGeralObj
    };
  }, [displayedSellersData, metasGerais, mesSelecionado]);

  const totalVendasMes = statsMes.faturamentoTotal;

  // Working day requirement computations
  const workingDaysAnalysis = useMemo(() => {
    const daysList = statsMes.metaGeralObj?.diasUteis || [];
    const totalDays = daysList.length || 26;
    
    const requiredDaily = statsMes.storeGoal > 0 ? (statsMes.storeGoal / totalDays) : 0;
    const actualDaily = totalDays > 0 ? (statsMes.faturamentoTotal / totalDays) : 0;
    const requiredRemainingDaily = statsMes.remainingToGoal > 0 ? (statsMes.remainingToGoal / Math.max(1, totalDays)) : 0;

    return {
      totalDays,
      requiredDaily,
      actualDaily,
      requiredRemainingDaily
    };
  }, [statsMes, mesSelecionado]);

  // Cashflow Balance Category
  const generalCashBalance = useMemo(() => {
    const total = statsMes.aVistaTotal + statsMes.crediarioTotal;
    if (total === 0) return { label: 'Sem faturamento lançado', type: 'neutral', pctAV: 0, pctCr: 0, advice: 'Foque em registrar vendas.' };
    const pctAV = (statsMes.aVistaTotal / total) * 100;
    const pctCr = (statsMes.crediarioTotal / total) * 100;
    
    if (pctAV >= 40 && pctAV <= 60) {
      return {
        label: 'Equilibrado (Ótimo Caixa)',
        type: 'balanced',
        pctAV,
        pctCr,
        advice: 'O fluxo de caixa está perfeitamente balanceado entre recebimentos imediatos e prazos.'
      };
    } else if (pctAV < 40) {
      return {
        label: 'Excesso de Parcelado / Crediário',
        type: 'high-crediario',
        pctAV,
        pctCr,
        advice: 'Alerta de liquidez: impulsione vendas à vista com pequenos descontos para reforçar o caixa imediato.'
      };
    } else {
      return {
        label: 'Predominância de À Vista',
        type: 'high-avista',
        pctAV,
        pctCr,
        advice: 'Excelente liquidez, mas considere expandir o crediário facilitado para elevar o ticket médio geral.'
      };
    }
  }, [statsMes]);

  // Custom high-end Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-3 rounded-xl shadow-lg border border-slate-800 text-[11px] font-sans">
          <p className="font-extrabold border-b border-slate-800 pb-1.5 mb-1.5 text-slate-300 tracking-tight">{label}</p>
          {payload.map((pld: any) => (
            <div key={pld.name} className="flex justify-between gap-6 py-0.5">
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2 h-2 rounded-full block shrink-0" style={{ backgroundColor: pld.color || pld.fill }} />
                {pld.name}:
              </span>
              <span className="font-black text-white">{formatCurrency(pld.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = totalVendasMes > 0 ? (data.value / totalVendasMes) * 100 : 0;
      return (
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-3 rounded-xl shadow-lg border border-slate-800 text-[11px] font-sans">
          <p className="font-extrabold border-b border-slate-800 pb-1.5 mb-1.5 text-slate-300 tracking-tight">{data.name}</p>
          <div className="flex justify-between gap-5">
            <span className="text-slate-400 font-bold">Total Faturado:</span>
            <span className="font-black text-white">{formatCurrency(data.value)}</span>
          </div>
          <div className="flex justify-between gap-5 mt-1">
            <span className="text-slate-400 font-bold">Participação:</span>
            <span className="font-black text-indigo-300">{percentage.toFixed(1)}%</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      
      {/* iOS Sleek Glass header */}
      <div id="chart-header-compartment" className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/95 backdrop-blur-md p-5 rounded-2xl border border-slate-100/80 shadow-xs">
        <div className="space-y-1">
          <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5.5 h-5.5 text-indigo-600 animate-pulse" />
            Análise Visual & Gráfica
          </h2>
          <p className="text-slate-500 text-xs font-medium">
            Métricas estratégicas de faturamento para <span className="text-indigo-600 font-bold">{formatMonthFull(mesSelecionado)}</span>. Avalie o faturamento, equipe e eficiência de canais.
          </p>
        </div>

        {/* Dynamic focus selector segmented control */}
        <div className="w-full md:w-auto md:min-w-[340px]">
          <SegmentedControl<'geral' | 'equipe' | 'canais'>
            options={['geral', 'equipe', 'canais']}
            selected={activeFocus}
            onChange={setActiveFocus}
            getLabel={(val) => val === 'geral' ? 'Geral' : val === 'equipe' ? 'Time' : 'Canais / Meios'}
            getIcon={(val) => val === 'geral' ? <Activity className="w-3.5 h-3.5" /> : val === 'equipe' ? <Award className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
          />
        </div>
      </div>

      {/* Dynamic Render Section with slide animations */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeFocus}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ type: 'spring', stiffness: 280, damping: 25 }}
          className="space-y-6"
        >
          {/* =======================================================
              FOCUS 1: GENERAL OVERVIEW (HISTORICAL TRENDS)
              ======================================================= */}
          {activeFocus === 'geral' && (
            <div id="focus-general-segment" className="space-y-6">
              
              {/* iOS High-Performance Store Progress Widget */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                
                {/* Store Progress towards General Goal */}
                <div className="bg-white rounded-2xl border border-slate-150/80 p-4.5 shadow-3xs flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Meta Comercial da Loja</span>
                      <Target className="w-4 h-4 text-indigo-500" />
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <h3 className="text-lg font-black text-slate-800 tracking-tight">
                        {formatCurrency(statsMes.faturamentoTotal)}
                      </h3>
                      <span className="text-[10px] font-bold text-slate-400">
                        de {formatCurrency(statsMes.storeGoal)}
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden relative border border-slate-200/20">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(statsMes.progressPct, 100)}%` }}
                        transition={{ duration: 0.6 }}
                        className="h-full rounded-full bg-indigo-600"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 mt-3 flex justify-between items-center text-[10px] font-bold text-slate-400">
                    <span className="uppercase">Atingimento Geral</span>
                    <span className="text-indigo-600 font-extrabold text-xs">{statsMes.progressPct.toFixed(1)}%</span>
                  </div>
                </div>

                {/* Remaining Amount & Daily Sales Requirement */}
                <div className="bg-white rounded-2xl border border-slate-150/80 p-4.5 shadow-3xs flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Falta para Meta Geral</span>
                      <Coins className="w-4 h-4 text-amber-500" />
                    </div>
                    <h3 className="text-lg font-black text-slate-800 tracking-tight">
                      {statsMes.remainingToGoal > 0 ? formatCurrency(statsMes.remainingToGoal) : 'Meta Atingida! 🎉'}
                    </h3>
                    <p className="text-[10.5px] text-slate-400 font-medium">
                      {statsMes.remainingToGoal > 0 
                        ? 'Necessário impulsionar faturamentos diários.' 
                        : 'Excelente esforço e faturamento comercial!'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 mt-3 flex justify-between items-center text-[10px] font-bold text-slate-400">
                    <span className="uppercase">Dias Úteis Estimados</span>
                    <span className="text-slate-700 font-black">{workingDaysAnalysis.totalDays} dias</span>
                  </div>
                </div>

                {/* Daily Requirement Analysis */}
                <div className="bg-white rounded-2xl border border-slate-150/80 p-4.5 shadow-3xs flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Meta Diária Projetada</span>
                      <Activity className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="flex items-baseline gap-1 flex-wrap">
                      <h3 className="text-base font-black text-emerald-600 tracking-tight">
                        {formatCurrency(workingDaysAnalysis.requiredDaily)}
                      </h3>
                      <span className="text-[10px] font-bold text-slate-400">/dia</span>
                    </div>
                    <p className="text-[10.5px] text-slate-400 font-medium">
                      Média diária realizada atual: <strong className="text-slate-600">{formatCurrency(workingDaysAnalysis.actualDaily)}</strong>
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 mt-3 flex justify-between items-center text-[10px] font-bold text-slate-400">
                    <span className="uppercase">Desempenho Diário</span>
                    <span className={`font-black flex items-center gap-0.5 text-[10px] ${workingDaysAnalysis.actualDaily >= workingDaysAnalysis.requiredDaily ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {workingDaysAnalysis.actualDaily >= workingDaysAnalysis.requiredDaily ? 'Acima da Meta' : 'Abaixo da Meta'}
                    </span>
                  </div>
                </div>

              </div>

              {/* Primary Histórico Chart: Faturamento vs Recebimento vs Metas */}
              <div className="bg-white rounded-2xl border border-slate-150/80 p-5 shadow-3xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                      <TrendingUp className="w-4.5 h-4.5 text-indigo-600" />
                      Evolução de Desempenho Comercial Histórico
                    </h3>
                    <p className="text-slate-400 text-[11px] font-semibold">Comparativo contínuo de Faturamentos de Vendas, Recebimentos e Metas Gerais</p>
                  </div>
                  <div className="flex flex-wrap gap-2.5 text-[10px] font-black uppercase tracking-wider self-start sm:self-center bg-slate-50 border border-slate-200/30 px-3 py-1.5 rounded-xl">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500 block" />Faturamento</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 block" />Recebidos</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500 block" />Metas</span>
                  </div>
                </div>

                <div className="w-full h-[280px]">
                  {dataConsolidadaMensal.length === 0 ? (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs py-10">
                      <Calendar className="w-10 h-10 text-slate-200 mb-2 animate-bounce" />
                      <span>Sem faturamentos suficientes para traçar a evolução histórica.</span>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={dataConsolidadaMensal}
                        margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="faturamentoGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#4338ca" stopOpacity={0.95} />
                            <stop offset="100%" stopColor="#6366f1" stopOpacity={0.7} />
                          </linearGradient>
                          <linearGradient id="recebimentoGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#047857" stopOpacity={0.95} />
                            <stop offset="100%" stopColor="#10b981" stopOpacity={0.7} />
                          </linearGradient>
                          <linearGradient id="metaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#b45309" stopOpacity={0.95} />
                            <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.7} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="mesFormatado" 
                          tickLine={false} 
                          axisLine={false} 
                          stroke="#94a3b8" 
                          fontSize={11} 
                          fontWeight={500}
                        />
                        <YAxis 
                          tickLine={false} 
                          axisLine={false} 
                          stroke="#94a3b8" 
                          fontSize={10}
                          tickFormatter={(val) => `R$ ${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                        />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                        <Bar name="Faturamento" dataKey="Faturamento" fill={FATURAMENTO_GRADIENT} radius={[4, 4, 0, 0]} />
                        <Bar name="Recebido" dataKey="Recebimentos" fill={RECEBIMENTO_GRADIENT} radius={[4, 4, 0, 0]} />
                        <Bar name="Meta" dataKey="Metas" fill={META_GRADIENT} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Balanced cash flow diagnostics widget */}
              <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-850 shadow-md relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-5">
                <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl" />
                
                <div className="space-y-1.5 z-10 text-center md:text-left">
                  <div className="flex items-center gap-1.5 justify-center md:justify-start">
                    <span className="bg-white/10 px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-widest text-indigo-300">
                      Diagnóstico Comercial Geral
                    </span>
                    <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                  </div>
                  <h4 className="text-sm font-black text-white tracking-tight">Proporção Faturada de Caixa no Mês</h4>
                  <p className="text-slate-400 text-[11px] leading-relaxed max-w-lg">
                    {generalCashBalance.advice}
                  </p>
                </div>

                <div className="bg-white/5 border border-white/10 p-3.5 rounded-xl text-center min-w-[150px] shrink-0 z-10">
                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Liquidez À Vista</span>
                  <p className="text-base font-black text-emerald-400 mt-1">{generalCashBalance.pctAV.toFixed(0)}%</p>
                  <span className="text-[9px] text-slate-400 font-semibold block mt-1 uppercase">
                    {generalCashBalance.label}
                  </span>
                </div>
              </div>

            </div>
          )}

          {/* =======================================================
              FOCUS 2: SALESPERSON PERFORMANCE (TEAM ANALYTICS)
              ======================================================= */}
          {activeFocus === 'equipe' && (
            <div id="focus-team-segment" className="space-y-6">
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Column A: MVP highlight profile widget (1/3 cols) */}
                <div className="bg-white rounded-2xl border border-slate-150/80 p-5 shadow-3xs flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">MVP Comercial do Mês</span>
                      <Award className="w-5 h-5 text-amber-500 fill-amber-500/20" />
                    </div>

                    {statsMes.mvp ? (
                      <div className="space-y-4 text-center py-2.5">
                        <div className="relative inline-block mx-auto">
                          <div 
                            className="w-14 h-14 rounded-full flex items-center justify-center text-sm font-black text-white shadow-md mx-auto"
                            style={{ 
                              background: `linear-gradient(135deg, ${statsMes.mvp.cor}, ${statsMes.mvp.cor}cc)`,
                              boxShadow: `0 4px 14px ${statsMes.mvp.cor}40`
                            }}
                          >
                            {statsMes.mvp.nome.slice(0, 2).toUpperCase()}
                          </div>
                          <span className="absolute -bottom-1 -right-1 bg-amber-500 text-white rounded-full p-1 border border-white shadow-sm">
                            <Flame className="w-3.5 h-3.5 fill-white" />
                          </span>
                        </div>

                        <div className="space-y-1">
                          <h4 className="text-sm font-black text-slate-800 tracking-tight">{statsMes.mvp.nome}</h4>
                          <span className="text-[9px] font-extrabold uppercase bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">
                            Destaque em Faturamento
                          </span>
                        </div>

                        <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-100 flex justify-between items-center text-left">
                          <div>
                            <span className="text-[8px] font-bold text-slate-400 block uppercase">Faturado Real</span>
                            <span className="text-xs font-black text-indigo-600">{formatCurrency(statsMes.mvp.realizadoVal)}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[8px] font-bold text-slate-400 block uppercase">Meta Realizada</span>
                            <span className="text-xs font-black text-emerald-600">+{statsMes.mvp.pct.toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-400 text-xs">
                        <Flame className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                        <span>Nenhum faturamento registrado para estipular o MVP.</span>
                      </div>
                    )}
                  </div>

                  <div className="text-[10px] leading-relaxed text-slate-400 italic text-center">
                    "O MVP do mês inspira o time a superar os limites comerciais e elevar o faturamento!"
                  </div>
                </div>

                {/* Column B: Goal VS Actual by salesperson (2/3 cols) */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-150/80 p-5 shadow-3xs space-y-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                      <Target className="w-4.5 h-4.5 text-amber-500" />
                      Meta vs. Realizado Comercial Individual
                    </h3>
                    <p className="text-slate-400 text-[11px] font-semibold">Desempenho faturado de cada vendedor em comparação com sua meta prevista</p>
                  </div>

                  <div className="w-full h-[240px]">
                    {dataMetasVendedores.filter(item => item.Vendido > 0 || item.Meta > 0).length === 0 ? (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                        <Target className="w-8 h-8 text-slate-200 mb-2" />
                        <span>Nenhuma meta ou venda registrada para o mês selecionado.</span>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={dataMetasVendedores}
                          margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis 
                            dataKey="name" 
                            tickLine={false} 
                            axisLine={false} 
                            stroke="#94a3b8" 
                            fontSize={11}
                            fontWeight={500}
                          />
                          <YAxis 
                            tickLine={false} 
                            axisLine={false} 
                            stroke="#94a3b8" 
                            fontSize={10}
                            tickFormatter={(val) => `R$ ${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                          />
                          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                          <Bar name="Faturamento Real" dataKey="Vendido" radius={[4, 4, 0, 0]}>
                            {dataMetasVendedores.map((entry, idx) => (
                              <Cell key={`cell-${idx}`} fill={entry.color} />
                            ))}
                          </Bar>
                          <Bar name="Meta Estipulada" dataKey="Meta" fill="#e2e8f0" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

              </div>

              {/* Dynamic Donut share chart */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center bg-white rounded-2xl border border-slate-150/80 p-5 shadow-3xs">
                
                {/* Visual Donut Chart */}
                <div className="relative flex items-center justify-center py-2">
                  {dataVendasPorVendedor.length === 0 ? (
                    <div className="text-slate-400 text-xs flex flex-col items-center justify-center py-10">
                      <PieIcon className="w-8 h-8 text-slate-200 mb-2" />
                      <span>Sem faturamentos registrados no mês.</span>
                    </div>
                  ) : (
                    <>
                      <div className="w-full h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={dataVendasPorVendedor}
                              cx="50%"
                              cy="50%"
                              innerRadius={65}
                              outerRadius={85}
                              paddingAngle={4}
                              dataKey="value"
                            >
                              {dataVendasPorVendedor.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomPieTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      
                      {/* Center Absolute labels */}
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Faturado Total</span>
                        <span className="text-base font-black text-slate-800">{formatCurrency(totalVendasMes)}</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Analytical breakdown metrics */}
                <div className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                      <PieIcon className="w-4.5 h-4.5 text-indigo-500" />
                      Participação & Share Comercial
                    </h3>
                    <p className="text-slate-400 text-[11px] font-semibold leading-relaxed">
                      Proporção de vendas realizadas por cada colaborador individual em relação ao faturamento global da empresa no mês de apuração.
                    </p>
                  </div>

                  {dataVendasPorVendedor.length > 0 && (
                    <div className="grid grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                      {dataVendasPorVendedor.map((item) => {
                        const pct = totalVendasMes > 0 ? (item.value / totalVendasMes) * 100 : 0;
                        return (
                          <div key={item.name} className="flex items-center gap-2 bg-slate-50/50 p-2 rounded-xl border border-slate-100">
                            <span 
                              className="w-2.5 h-2.5 rounded-full block shrink-0" 
                              style={{ backgroundColor: item.color }}
                            />
                            <div className="space-y-0.5 min-w-0">
                              <span className="text-[10px] font-bold text-slate-800 block truncate">{item.name}</span>
                              <span className="text-[10px] font-extrabold text-slate-400 block">
                                {formatCurrency(item.value)} <strong className="text-indigo-600 font-extrabold">({pct.toFixed(0)}%)</strong>
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

          {/* =======================================================
              FOCUS 3: CHANNELS & MEANS OF PAYMENT (CAIXA / CANAL)
              ======================================================= */}
          {activeFocus === 'canais' && (
            <div id="focus-channels-segment" className="space-y-6">
              
              {/* Canal Físico VS Online breakdown card */}
              <div className="bg-white rounded-2xl border border-slate-150/80 p-5 shadow-3xs space-y-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                    <Smartphone className="w-4.5 h-4.5 text-cyan-600" />
                    Faturamento por Canal de Atendimento
                  </h3>
                  <p className="text-slate-400 text-[11px] font-semibold">Proporção comercial entre as vendas da Loja Física e vendas digitais (WhatsApp, Redes Sociais)</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1.5">
                  
                  {/* Físico Widget Card */}
                  <div className="bg-blue-50/30 border border-blue-100/50 rounded-2xl p-4 flex items-center justify-between">
                    <div className="space-y-1.5">
                      <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" /> LOJA FÍSICA
                      </span>
                      <h4 className="text-base font-black text-slate-800">{formatCurrency(statsMes.fisicoVendas)}</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Metas e faturamentos presenciais</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black text-blue-600 bg-blue-100/60 px-3 py-1 rounded-xl">
                        {statsMes.pctFisico.toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  {/* Online Widget Card */}
                  <div className="bg-cyan-50/30 border border-cyan-100/50 rounded-2xl p-4 flex items-center justify-between">
                    <div className="space-y-1.5">
                      <span className="text-[9px] font-black text-cyan-600 uppercase tracking-widest flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5" /> ONLINE & SOCIAL
                      </span>
                      <h4 className="text-base font-black text-slate-800">{formatCurrency(statsMes.onlineVendas)}</h4>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Atendimento digital, WhatsApp</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black text-cyan-600 bg-cyan-100/60 px-3 py-1 rounded-xl">
                        {statsMes.pctOnline.toFixed(0)}%
                      </span>
                    </div>
                  </div>

                </div>

                {/* Symmetrical Dual Proportion Track */}
                <div className="space-y-1.5 pt-1">
                  <div className="w-full h-3 bg-slate-100 rounded-full flex overflow-hidden border border-slate-200/40">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${statsMes.pctFisico > 0 || statsMes.pctOnline > 0 ? statsMes.pctFisico : 50}%` }}
                      className="h-full bg-blue-500 relative"
                    />
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${statsMes.pctFisico > 0 || statsMes.pctOnline > 0 ? statsMes.pctOnline : 50}%` }}
                      className="h-full bg-cyan-500 relative"
                    />
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-extrabold text-slate-400 px-0.5 uppercase tracking-wide">
                    <span className="text-blue-600">Loja Física ({statsMes.pctFisico.toFixed(0)}%)</span>
                    <span className="text-cyan-600">Online & Social ({statsMes.pctOnline.toFixed(0)}%)</span>
                  </div>
                </div>
              </div>

              {/* Caixa vs Cartao historical trends */}
              <div className="bg-white rounded-2xl border border-slate-150/80 p-5 shadow-3xs space-y-6">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                      <Wallet className="w-4.5 h-4.5 text-emerald-600" />
                      Dinheiro no Caixa vs. Recebimentos no Cartão
                    </h3>
                    <p className="text-slate-400 text-[11px] font-semibold">Comparativo histórico de fluxos financeiros por meios de pagamento (caixa físico x digital)</p>
                  </div>
                  
                  <div className="flex flex-wrap gap-3 text-[10px] font-black uppercase tracking-wider">
                    <span className="flex items-center gap-1 text-emerald-600">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block" />
                      Dinheiro Caixa
                    </span>
                    <span className="flex items-center gap-1 text-blue-600">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500 block" />
                      Recebimento Cartão
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                  
                  {/* Historical Column Bars Chart (3/5 cols) */}
                  <div className="lg:col-span-3 space-y-2">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Histórico de Recebimentos Registrados</h4>
                    
                    <div className="w-full h-[240px]">
                      {dataCaixaCartaoTrend.filter(d => d["Dinheiro Caixa"] > 0 || d["Recebimento Cartão"] > 0).length === 0 ? (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs py-10 bg-slate-50/50 rounded-2xl border border-slate-100">
                          <Coins className="w-8 h-8 text-slate-200 mb-2" />
                          <p>Sem lançamentos financeiros de caixa ou cartão.</p>
                          <p className="text-[9px] text-slate-400 mt-1 uppercase font-black">Adicione-os na aba "Gerente +"</p>
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={dataCaixaCartaoTrend}
                            margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis 
                              dataKey="mesFormatado" 
                              tickLine={false} 
                              axisLine={false} 
                              stroke="#94a3b8" 
                              fontSize={11} 
                              fontWeight={500}
                            />
                            <YAxis 
                              tickLine={false} 
                              axisLine={false} 
                              stroke="#94a3b8" 
                              fontSize={10}
                              tickFormatter={(val) => `R$ ${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                            <Bar name="Dinheiro Caixa" dataKey="Dinheiro Caixa" fill="#10b981" radius={[4, 4, 0, 0]} />
                            <Bar name="Recebimento Cartão" dataKey="Recebimento Cartão" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>

                  {/* Current Selected Month Highlight panel (2/5 cols) */}
                  <div className="lg:col-span-2 bg-slate-50/70 p-4.5 rounded-2xl border border-slate-100 flex flex-col justify-between space-y-4">
                    {(() => {
                      const currentMG = metasGerais.find(mg => mg.mes === mesSelecionado);
                      const caixaVal = currentMG?.entradasCaixaRealizado || 0;
                      const cartaoVal = currentMG?.recebimentosCartaoRealizado || 0;
                      const totalVal = caixaVal + cartaoVal;
                      
                      const caixaPct = totalVal > 0 ? (caixaVal / totalVal) * 100 : 0;
                      const cartaoPct = totalVal > 0 ? (cartaoVal / totalVal) * 100 : 0;

                      return (
                        <div className="space-y-4 h-full flex flex-col justify-between">
                          <div className="space-y-3.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Foco de Apuração</span>
                              <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 border border-indigo-100/50 px-2.5 py-0.5 rounded-lg">
                                {formatMonth(mesSelecionado)}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3.5">
                              <div className="bg-white p-3 rounded-xl border border-slate-100">
                                <span className="text-[9px] font-extrabold text-slate-400 uppercase block">Dinheiro Caixa</span>
                                <span className="text-xs font-black text-emerald-600 mt-1 block">{formatCurrency(caixaVal)}</span>
                              </div>
                              <div className="bg-white p-3 rounded-xl border border-slate-100">
                                <span className="text-[9px] font-extrabold text-slate-400 uppercase block">Recebido Cartão</span>
                                <span className="text-xs font-black text-blue-600 mt-1 block">{formatCurrency(cartaoVal)}</span>
                              </div>
                            </div>

                            <div className="space-y-1.5 pt-1">
                              <div className="flex justify-between text-[10.5px] font-extrabold text-slate-500">
                                <span className="text-emerald-600">Dinheiro ({caixaPct.toFixed(0)}%)</span>
                                <span className="text-blue-600">Cartão ({cartaoPct.toFixed(0)}%)</span>
                              </div>
                              
                              <div className="w-full h-3 bg-slate-200/60 rounded-full flex overflow-hidden shadow-inner border border-slate-100">
                                <div 
                                  className="h-full bg-emerald-500 transition-all duration-500" 
                                  style={{ width: `${totalVal > 0 ? caixaPct : 50}%` }} 
                                />
                                <div 
                                  className="h-full bg-blue-500 transition-all duration-500" 
                                  style={{ width: `${totalVal > 0 ? cartaoPct : 50}%` }} 
                                />
                              </div>
                            </div>
                          </div>

                          <div className="pt-3.5 border-t border-slate-200/50 space-y-1.5">
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-slate-500 font-extrabold">Faturado Geral Lançado:</span>
                              <span className="font-black text-slate-800">{formatCurrency(totalVal)}</span>
                            </div>
                            <p className="text-[10px] text-slate-400 leading-relaxed">
                              O controle do dinheiro em caixa auxilia na redução de taxas de intermediação financeira geradas pelas operadoras de cartão.
                            </p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                </div>
              </div>

            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

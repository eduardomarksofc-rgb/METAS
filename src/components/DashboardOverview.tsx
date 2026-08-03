import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Vendedor, Recebimento, Meta, MetaGeral } from '../types';
import { formatCurrency, formatMonth, formatMonthFull, getDefaultWorkingDays, getWorkingDaysRemaining } from '../utils';
import SellerRanking from './SellerRanking';
import { 
  TrendingUp, 
  DollarSign, 
  Target, 
  Clock, 
  Award, 
  ArrowUpRight, 
  Flame, 
  Wallet,
  Coins,
  CreditCard,
  Calendar,
  CheckCircle2,
  MessageSquare,
  Sparkles,
  Smartphone,
  Building2,
  TrendingDown,
  Activity,
  Zap,
  Info,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
  User,
  Plus,
  X,
  Compass,
  ArrowRight,
  BarChart3
} from 'lucide-react';

interface DashboardOverviewProps {
  vendedores: Vendedor[];
  recebimentos: Recebimento[];
  metas: Meta[];
  metasGerais: MetaGeral[];
  mesSelecionado: string;
  setMesSelecionado: (mes: string) => void;
  onNavigateToTab: (tab: string) => void;
  onAddMonth?: (mes: string) => void;
  isMonthClosed?: boolean;
}

export default function DashboardOverview({
  vendedores,
  recebimentos,
  metas,
  metasGerais,
  mesSelecionado,
  setMesSelecionado,
  onNavigateToTab,
  onAddMonth,
  isMonthClosed
}: DashboardOverviewProps) {
  
  // Local state for Month Creation Modal
  const [isMonthModalOpen, setIsMonthModalOpen] = useState(false);
  const [monthInput, setMonthInput] = useState('');

  // Local state for 3-Month Chart View Mode
  const [chartMode, setChartMode] = useState<'vendasMeta' | 'vendasRecebido' | 'todos'>('vendasMeta');

  // Extract all unique months from metas & metasGerais to populate the filter
  const mesesDisponiveis = useMemo(() => {
    const meses = new Set<string>();
    metas.forEach(m => meses.add(m.mes));
    metasGerais.forEach(mg => meses.add(mg.mes));
    
    // Sort descending (newest first)
    return Array.from(meses).sort((a, b) => b.localeCompare(a));
  }, [metas, metasGerais]);

  // 3-Month Comparison Analysis (Current month + 2 previous months)
  const last3MonthsData = useMemo(() => {
    if (!mesSelecionado) return [];

    const [yearStr, monthStr] = mesSelecionado.split('-');
    const currentYear = parseInt(yearStr, 10);
    const currentMonthNum = parseInt(monthStr, 10);

    const monthsToFetch: string[] = [];
    for (let i = 2; i >= 0; i--) {
      const date = new Date(currentYear, currentMonthNum - 1 - i, 1);
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      monthsToFetch.push(`${y}-${m}`);
    }

    const activeSellerIds = new Set(vendedores.map(v => v.id));

    return monthsToFetch.map((mStr, idx) => {
      const filteredMetas = metas.filter(m => m.mes === mStr && activeSellerIds.has(m.vendedorId));
      const filteredRecebimentos = recebimentos.filter(r => r.data.startsWith(mStr) && activeSellerIds.has(r.vendedorId));
      const metaGeralObj = metasGerais.find(mg => mg.mes === mStr);

      const baseVendas = filteredMetas.reduce((sum, m) => sum + m.valorRealizado, 0);
      const totalVendas = (metaGeralObj?.vendasRealizadoOverride !== undefined && metaGeralObj?.vendasRealizadoOverride !== null)
        ? metaGeralObj.vendasRealizadoOverride
        : baseVendas;

      const totalMeta = filteredMetas.reduce((sum, m) => sum + m.valorMeta, 0);
      const storeGoal = metaGeralObj?.vendasMeta || totalMeta || 0;

      const baseRecebido = filteredRecebimentos.reduce((sum, r) => sum + r.valor, 0);
      const entradasCaixa = metaGeralObj?.entradasCaixaRealizado || 0;
      const recebimentosCartao = metaGeralObj?.recebimentosCartaoRealizado || 0;
      const totalRecebidoCalculado = baseRecebido + entradasCaixa + recebimentosCartao;

      const totalRecebido = (metaGeralObj?.recebimentosRealizadoOverride !== undefined && metaGeralObj?.recebimentosRealizadoOverride !== null)
        ? metaGeralObj.recebimentosRealizadoOverride
        : totalRecebidoCalculado;

      const baseCrediario = filteredMetas.reduce((sum, m) => sum + (m.valorCrediario || 0), 0);
      const totalCrediario = (metaGeralObj?.duplicatasRealizadoOverride !== undefined && metaGeralObj?.duplicatasRealizadoOverride !== null)
        ? metaGeralObj.duplicatasRealizadoOverride
        : baseCrediario;

      const percentMeta = storeGoal > 0 ? (totalVendas / storeGoal) * 100 : 0;
      const isCurrentMonth = mStr === mesSelecionado;

      let growthPct = 0;
      if (idx > 0) {
        const prevMonthStr = monthsToFetch[idx - 1];
        const prevMetas = metas.filter(m => m.mes === prevMonthStr && activeSellerIds.has(m.vendedorId));
        const prevMg = metasGerais.find(mg => mg.mes === prevMonthStr);
        const prevBase = prevMetas.reduce((sum, m) => sum + m.valorRealizado, 0);
        const prevVendas = (prevMg?.vendasRealizadoOverride !== undefined && prevMg?.vendasRealizadoOverride !== null)
          ? prevMg.vendasRealizadoOverride
          : prevBase;

        if (prevVendas > 0) {
          growthPct = ((totalVendas - prevVendas) / prevVendas) * 100;
        } else if (totalVendas > 0) {
          growthPct = 100;
        }
      }

      return {
        mesKey: mStr,
        label: formatMonthFull(mStr).split(' de ')[0],
        shortLabel: formatMonth(mStr),
        yearLabel: mStr.split('-')[0],
        totalVendas,
        storeGoal,
        totalRecebido,
        totalCrediario,
        percentMeta,
        isCurrentMonth,
        growthPct
      };
    });
  }, [mesSelecionado, vendedores, metas, recebimentos, metasGerais]);

  // Set default month if not set
  React.useEffect(() => {
    if (!mesSelecionado && mesesDisponiveis.length > 0) {
      setMesSelecionado(mesesDisponiveis[0]);
    }
  }, [mesesDisponiveis, mesSelecionado, setMesSelecionado]);

  // Core Calculations for Selected Month
  const stats = useMemo(() => {
    const activeSellerIds = new Set(vendedores.map(v => v.id));

    const filteredRecebimentos = recebimentos.filter(r => 
      r.data.startsWith(mesSelecionado) && activeSellerIds.has(r.vendedorId)
    );
    const filteredMetas = metas.filter(m => 
      m.mes === mesSelecionado && activeSellerIds.has(m.vendedorId)
    );

    // Retrieve active store general meta from gerente config
    const metaGeralObj = metasGerais.find(mg => mg.mes === mesSelecionado);

    // 1. Vendas with general config override support
    const baseVendas = filteredMetas.reduce((sum, m) => sum + m.valorRealizado, 0);
    const totalVendas = (metaGeralObj?.vendasRealizadoOverride !== undefined && metaGeralObj?.vendasRealizadoOverride !== null)
      ? metaGeralObj.vendasRealizadoOverride
      : baseVendas;

    // 2. Recebidos: salespeople individual received receipts + Caixa and Cartão manager inputs
    const baseRecebido = filteredRecebimentos.reduce((sum, r) => sum + r.valor, 0);
    const entradasCaixa = metaGeralObj?.entradasCaixaRealizado || 0;
    const recebimentosCartao = metaGeralObj?.recebimentosCartaoRealizado || 0;
    const totalRecebidoCalculado = baseRecebido + entradasCaixa + recebimentosCartao;

    const totalRecebido = (metaGeralObj?.recebimentosRealizadoOverride !== undefined && metaGeralObj?.recebimentosRealizadoOverride !== null)
      ? metaGeralObj.recebimentosRealizadoOverride
      : totalRecebidoCalculado;

    const totalPendente = Math.max(0, totalVendas - totalRecebido);
    
    const totalMeta = filteredMetas.reduce((sum, m) => sum + m.valorMeta, 0);
    const percentMeta = totalMeta > 0 ? (totalVendas / totalMeta) * 100 : 0;

    const storeGoal = metaGeralObj?.vendasMeta || totalMeta || 100000;
    const storeProgressPct = storeGoal > 0 ? (totalVendas / storeGoal) * 100 : 0;

    // Cash and Crediario totals from individual metas/achievements
    const totalAVista = filteredMetas.reduce((sum, m) => sum + (m.valorAVista || 0), 0);
    
    // Duplicatas (crediario) with general config override support
    const baseCrediario = filteredMetas.reduce((sum, m) => sum + (m.valorCrediario || 0), 0);
    const totalCrediario = (metaGeralObj?.duplicatasRealizadoOverride !== undefined && metaGeralObj?.duplicatasRealizadoOverride !== null)
      ? metaGeralObj.duplicatasRealizadoOverride
      : baseCrediario;

    // Duplicatas & Recebimentos goals from metaGeralObj or calculated defaults
    const duplicatasMeta = metaGeralObj?.duplicatasMeta ?? (storeGoal * 0.5);
    const recebimentosMeta = metaGeralObj?.recebimentosMeta ?? (storeGoal * 0.8);

    // Remaining goal values for the month
    const remainingToGoal = Math.max(0, storeGoal - totalVendas);
    const remainingDuplicatasToGoal = Math.max(0, duplicatasMeta - totalCrediario);
    const remainingRecebimentosToGoal = Math.max(0, recebimentosMeta - totalRecebido);

    const totalVistaCrediarioCombined = totalAVista + totalCrediario;

    const pctAVista = totalVistaCrediarioCombined > 0 ? (totalAVista / totalVistaCrediarioCombined) * 100 : 0;
    const pctCrediario = totalVistaCrediarioCombined > 0 ? (totalCrediario / totalVistaCrediarioCombined) * 150 : 0; // wait, let's keep the formula correct pctCrediario = (totalCrediario / combined) * 100
    const calculatedPctCrediario = totalVistaCrediarioCombined > 0 ? (totalCrediario / totalVistaCrediarioCombined) * 100 : 0;
    const alertaVistaMaior = totalAVista > totalCrediario && totalVistaCrediarioCombined > 0;

    return {
      totalVendas,
      totalRecebido,
      totalPendente,
      totalMeta,
      percentMeta,
      storeGoal,
      storeProgressPct,
      remainingToGoal,
      duplicatasMeta,
      recebimentosMeta,
      remainingDuplicatasToGoal,
      remainingRecebimentosToGoal,
      metaGeralObj,
      totalAVista,
      totalCrediario,
      pctAVista,
      pctCrediario: calculatedPctCrediario,
      alertaVistaMaior
    };
  }, [recebimentos, metas, metasGerais, mesSelecionado, vendedores]);

  // Working day calculations & daily targets for all 3 pillars
  const workingDaysAnalysis = useMemo(() => {
    const diasUteisAtuais = stats.metaGeralObj?.diasUteis || getDefaultWorkingDays(mesSelecionado);
    const diasRestantes = getWorkingDaysRemaining(diasUteisAtuais, mesSelecionado);
    
    const totalDaysCount = diasUteisAtuais.length || 26;
    const remainingDaysCount = diasRestantes.length;
    const passedDaysCount = Math.max(1, totalDaysCount - remainingDaysCount);

    // Current daily average sales
    const dailyAverage = stats.totalVendas / passedDaysCount;
    
    // Projected end of month sales
    const projectedSales = dailyAverage * totalDaysCount;
    const projectionPctOfGoal = stats.storeGoal > 0 ? (projectedSales / stats.storeGoal) * 100 : 0;
    const meetsGoal = projectedSales >= stats.storeGoal;

    // 1. Vendas Gerais Daily Goals
    const originalRequiredDaily = stats.storeGoal / totalDaysCount;
    const remainingRequiredDaily = remainingDaysCount > 0 
      ? (stats.remainingToGoal / remainingDaysCount) 
      : 0;

    // 2. Duplicatas (Crediário) Daily Goals
    const duplicatasRequiredDaily = remainingDaysCount > 0
      ? (stats.remainingDuplicatasToGoal / remainingDaysCount)
      : 0;

    // 3. Recebimentos Daily Goals
    const recebimentosRequiredDaily = remainingDaysCount > 0
      ? (stats.remainingRecebimentosToGoal / remainingDaysCount)
      : 0;

    return {
      diasUteisAtuais,
      diasRestantes,
      totalDaysCount,
      remainingDaysCount,
      passedDaysCount,
      dailyAverage,
      projectedSales,
      projectionPctOfGoal,
      meetsGoal,
      originalRequiredDaily,
      remainingRequiredDaily,
      duplicatasRequiredDaily,
      recebimentosRequiredDaily
    };
  }, [stats, mesSelecionado]);

  // Calculate salesperson performance list for the selected month (consolidating split registrations)
  const rankingVendedores = useMemo(() => {
    const map = new Map<string, {
      vendedor: Vendedor;
      vendasVal: number;
      recebimentosVal: number;
      metaVal: number;
      aVistaVal: number;
      crediarioVal: number;
      canals: string[];
    }>();

    vendedores.forEach(v => {
      const key = v.nome.trim();
      const vMetaObj = metas.find(m => m.vendedorId === v.id && m.mes === mesSelecionado);
      const vVendas = vMetaObj ? vMetaObj.valorRealizado : 0;
      const vMeta = vMetaObj ? vMetaObj.valorMeta : 0;
      const vAVista = vMetaObj ? (vMetaObj.valorAVista || 0) : 0;
      const vCrediario = vMetaObj ? (vMetaObj.valorCrediario || 0) : 0;
      
      const vRecebimentos = recebimentos
        .filter(r => r.vendedorId === v.id && r.data.startsWith(mesSelecionado))
        .reduce((sum, r) => sum + r.valor, 0);

      if (!map.has(key)) {
        map.set(key, {
          vendedor: v,
          vendasVal: vVendas,
          recebimentosVal: vRecebimentos,
          metaVal: vMeta,
          aVistaVal: vAVista,
          crediarioVal: vCrediario,
          canals: [v.canal || 'Físico']
        });
      } else {
        const existing = map.get(key)!;
        existing.vendasVal += vVendas;
        existing.recebimentosVal += vRecebimentos;
        existing.metaVal += vMeta;
        existing.aVistaVal += vAVista;
        existing.crediarioVal += vCrediario;
        if (!existing.canals.includes(v.canal || 'Físico')) {
          existing.canals.push(v.canal || 'Físico');
        }
      }
    });

    return Array.from(map.values()).map(item => {
      const vPercentMeta = item.metaVal > 0 ? (item.vendasVal / item.metaVal) * 100 : 0;
      const totalVistaCrediario = item.aVistaVal + item.crediarioVal;
      const pctAVista = totalVistaCrediario > 0 ? (item.aVistaVal / totalVistaCrediario) * 100 : 0;
      const pctCrediario = totalVistaCrediario > 0 ? (item.crediarioVal / totalVistaCrediario) * 100 : 0;

      return {
        vendedor: item.vendedor,
        vendasVal: item.vendasVal,
        recebimentosVal: item.recebimentosVal,
        metaVal: item.metaVal,
        aVistaVal: item.aVistaVal,
        crediarioVal: item.crediarioVal,
        pctAVista,
        pctCrediario,
        percentMeta: vPercentMeta,
        canals: item.canals
      };
    }).sort((a, b) => b.vendasVal - a.vendasVal); // Sort by highest sales
  }, [vendedores, recebimentos, metas, mesSelecionado]);

  const topVendedor = rankingVendedores[0]?.vendasVal > 0 ? rankingVendedores[0] : null;

  // Breakdown by channel (Físico vs Online)
  const channelStats = useMemo(() => {
    let fisicoVendas = 0;
    let onlineVendas = 0;

    rankingVendedores.forEach(item => {
      if (item.canals.includes('Online')) {
        onlineVendas += item.vendasVal;
      } else {
        fisicoVendas += item.vendasVal;
      }
    });

    const totalCanais = fisicoVendas + onlineVendas;
    return {
      fisicoVendas,
      onlineVendas,
      pctFisico: totalCanais > 0 ? (fisicoVendas / totalCanais) * 100 : 50,
      pctOnline: totalCanais > 0 ? (onlineVendas / totalCanais) * 100 : 50
    };
  }, [rankingVendedores]);

  // Breakdown by Payment Means (Dinheiro vs Cartão)
  const paymentMeansStats = useMemo(() => {
    const caixaVal = stats.metaGeralObj?.entradasCaixaRealizado || 0;
    const cartaoVal = stats.metaGeralObj?.recebimentosCartaoRealizado || 0;
    const totalVal = caixaVal + cartaoVal;

    return {
      caixaVal,
      cartaoVal,
      totalVal,
      caixaPct: totalVal > 0 ? (caixaVal / totalVal) * 100 : 0,
      cartaoPct: totalVal > 0 ? (cartaoVal / totalVal) * 100 : 0
    };
  }, [stats]);

  // Handle Month Creation submit
  const handleCreateMonthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!monthInput) return;
    
    if (onAddMonth) {
      onAddMonth(monthInput);
      setIsMonthModalOpen(false);
      setMonthInput('');
    } else {
      alert('Funcionalidade de criação de mês indisponível.');
    }
  };

  // WhatsApp Group Report Generator
  const getWhatsAppLink = () => {
    const nomeMes = formatMonthFull(mesSelecionado).split(' de ')[0].toUpperCase();
    const totalDiasRestantes = workingDaysAnalysis.remainingDaysCount;

    let text = `📊 *ACOMPANHAMENTO DE METAS - ${nomeMes}* 📊\n`;
    text += `⏳ *Faltam ${totalDiasRestantes} dias úteis para o fechamento do mês*\n\n`;

    // Sort sellers alphabetically for clean view
    const sortedSellers = [...rankingVendedores].sort((a, b) => a.vendedor.nome.localeCompare(b.vendedor.nome));

    sortedSellers.forEach(s => {
      const faltaVal = Math.max(0, s.metaVal - s.vendasVal);
      const metaDiaria = (faltaVal > 0 && totalDiasRestantes > 0) ? (faltaVal / totalDiasRestantes) : 0;

      text += `👤 *${s.vendedor.nome.toUpperCase()}*\n`;
      text += `✅ Vendido: ${formatCurrency(s.vendasVal)}\n`;
      text += `📉 Falta: ${formatCurrency(faltaVal)}\n`;
      text += `🔥 Meta Diária: ${formatCurrency(metaDiaria)}\n`;

      // Aviso se vendas À Vista forem 50% ou mais em relação ao Crediário
      if ((s.aVistaVal + s.crediarioVal) > 0 && s.pctAVista >= 50) {
        text += `⚠️ *Aviso:* À Vista (${s.pctAVista.toFixed(0)}%) elevado. O ideal é focar no Crediário (${s.pctCrediario.toFixed(0)}%)!\n`;
      }

      text += `\n`;
    });

    // Store totals (LOJA)
    const vendasMeta = stats.storeGoal;
    const vendasRealizado = stats.totalVendas;
    const lojaFalta = Math.max(0, vendasMeta - vendasRealizado);
    const lojaMetaDiaria = workingDaysAnalysis.remainingRequiredDaily;

    const duplicatasMeta = stats.duplicatasMeta;
    const duplicatasRealizado = stats.totalCrediario;
    const duplicatasFalta = Math.max(0, duplicatasMeta - duplicatasRealizado);
    const duplicatasMetaDiaria = workingDaysAnalysis.duplicatasRequiredDaily;

    const recebimentosMeta = stats.recebimentosMeta;
    const recebimentosRealizado = stats.totalRecebido;
    const recebimentosFalta = Math.max(0, recebimentosMeta - recebimentosRealizado);
    const recebimentosMetaDiaria = workingDaysAnalysis.recebimentosRequiredDaily;

    text += `🏢 *METAS DA LOJA*\n`;
    text += `🛍️ *Vendas Gerais:* ${formatCurrency(vendasRealizado)} / ${formatCurrency(vendasMeta)}\n`;
    text += `   🔥 Meta Diária: ${formatCurrency(lojaMetaDiaria)}/dia\n\n`;

    text += `💳 *Duplicatas (Crediário):* ${formatCurrency(duplicatasRealizado)} / ${formatCurrency(duplicatasMeta)}\n`;
    text += `   🔥 Meta Diária: ${formatCurrency(duplicatasMetaDiaria)}/dia\n\n`;

    text += `💰 *Recebimentos:* ${formatCurrency(recebimentosRealizado)} / ${formatCurrency(recebimentosMeta)}\n`;
    text += `   🔥 Meta Diária: ${formatCurrency(recebimentosMetaDiaria)}/dia\n`;

    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-6">
      
      {/* Floating Action Button (FAB) for WhatsApp Report Share */}
      <div className="fixed bottom-26 right-4 sm:bottom-28 sm:right-6 lg:bottom-8 lg:right-8 z-40">
        <motion.a
          href={getWhatsAppLink()}
          target="_blank"
          rel="noopener noreferrer"
          whileHover={{ scale: 1.04, y: -2 }}
          whileTap={{ scale: 0.96 }}
          className="flex items-center gap-2 bg-emerald-500/90 hover:bg-emerald-600 text-white pl-3.5 pr-4 py-2.5 rounded-2xl shadow-[0_12px_30px_rgba(16,185,129,0.3)] backdrop-blur-md border border-emerald-400/25 transition-all duration-200 font-extrabold text-xs tracking-tight uppercase cursor-pointer"
        >
          <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
            <MessageSquare className="w-3.5 h-3.5 text-white fill-white/10" />
          </div>
          <span className="font-display">Enviar Relatório</span>
        </motion.a>
      </div>
      
      {/* iOS Inspired Glassmorphic Header */}
      <div id="ios-header-card" className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-[32px] border border-slate-200 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 sm:gap-6 relative overflow-hidden">
        <div className="space-y-1 sm:space-y-2 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              Metas de Performance
            </h2>
            {isMonthClosed && (
              <span className="px-2.5 py-0.5 bg-amber-500/15 border border-amber-500/30 text-amber-800 text-[10px] font-black uppercase tracking-wider rounded-full flex items-center gap-1 shrink-0">
                🔒 Mês Encerrado
              </span>
            )}
          </div>
          <p className="text-slate-500 text-[10px] sm:text-xs font-bold uppercase tracking-widest truncate">
            {isMonthClosed ? 'Dados Congelados' : 'Acompanhamento em tempo real'} • <span className="text-indigo-600 font-black">{formatMonthFull(mesSelecionado)}</span>
          </p>
        </div>

        {/* Dynamic iOS Horizontal Segment Month Slider with "+" Creator Button */}
        <div className="w-full lg:w-auto flex items-center gap-2 bg-slate-100/70 p-1.5 rounded-2xl border border-slate-200/40">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none max-w-full sm:max-w-[420px] lg:max-w-md py-0.5 min-w-0">
            {mesesDisponiveis.map(m => {
              const isSelected = mesSelecionado === m;
              return (
                <button
                  key={m}
                  onClick={() => setMesSelecionado(m)}
                  className={`relative px-3 sm:px-4 py-2 rounded-xl text-xs font-black tracking-tight transition-all duration-200 whitespace-nowrap cursor-pointer shrink-0 ${
                    isSelected 
                      ? 'bg-white text-slate-900 shadow-sm border border-slate-200/30' 
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="active-month-tab-pill"
                      className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-200/30 z-0"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 uppercase">{formatMonthFull(m).split(' de ')[0].slice(0, 3)} {m.split('-')[0].substring(2)}</span>
                </button>
              );
            })}
          </div>

          {/* Plus Creator Button */}
          {onAddMonth && (
            <button
              onClick={() => setIsMonthModalOpen(true)}
              title="Criar Novo Mês Comercial"
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer border border-transparent flex items-center justify-center shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Dynamic 3-Pillar Daily Goals Card Bar (Vendas Gerais, Duplicatas, Recebimentos) */}
      <AnimatePresence mode="wait">
        <motion.div 
          key={`metas-${mesSelecionado}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          id="metas-diarias-card" 
          className="bg-white rounded-2xl sm:rounded-[28px] p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-xl bg-amber-50 text-amber-600 shrink-0">
                  <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
                </span>
                <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">Ritmo Comercial & Metas Diárias</h3>
              </div>
              <p className="text-slate-400 text-[10px] sm:text-xs font-bold uppercase tracking-wider leading-relaxed">
                Metas necessárias p/ <span className="text-indigo-600 font-black">{workingDaysAnalysis.remainingDaysCount} dias úteis restantes</span> (de {workingDaysAnalysis.totalDaysCount} dias)
              </p>
            </div>

            <div className="flex items-center gap-2 bg-indigo-50/70 border border-indigo-100 text-indigo-700 px-3 py-1.5 rounded-xl text-xs font-black shrink-0">
              <Calendar className="w-3.5 h-3.5" />
              <span>{workingDaysAnalysis.remainingDaysCount} dias restantes</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            
            {/* Card 1: Vendas Gerais */}
            <motion.div 
              layout
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
              className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/60 space-y-3 relative overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-all shadow-3xs hover:shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 flex items-center gap-1 min-w-0 truncate">
                    <TrendingUp className="w-3.5 h-3.5 shrink-0" /> Vendas Gerais (Loja)
                  </span>
                  <span className="text-[9px] font-black bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-mono shrink-0">
                    {(stats.storeGoal > 0 ? (stats.totalVendas / stats.storeGoal) * 100 : 0).toFixed(0)}%
                  </span>
                </div>

                <div>
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wide block">
                    Meta Diária Necessária
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5 min-w-0">
                    <h4 className="text-xl sm:text-2xl font-black text-indigo-900 font-mono tracking-tight truncate">
                      {formatCurrency(workingDaysAnalysis.remainingRequiredDaily)}
                    </h4>
                    <span className="text-xs font-bold text-slate-400 shrink-0">/dia</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/50 grid grid-cols-2 gap-2 text-[10px]">
                <div className="min-w-0">
                  <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Meta Mês:</span>
                  <span className="font-black text-slate-800 font-mono truncate block">{formatCurrency(stats.storeGoal)}</span>
                </div>
                <div className="min-w-0">
                  <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Realizado:</span>
                  <span className="font-black text-indigo-600 font-mono truncate block">{formatCurrency(stats.totalVendas)}</span>
                </div>
              </div>
            </motion.div>

            {/* Card 2: Vendas em Duplicata (Crediário) */}
            <motion.div 
              layout
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
              className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/60 space-y-3 relative overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-all shadow-3xs hover:shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-600 flex items-center gap-1 min-w-0 truncate">
                    <CreditCard className="w-3.5 h-3.5 shrink-0" /> Duplicatas (Crediário)
                  </span>
                  <span className="text-[9px] font-black bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-mono shrink-0">
                    {(stats.duplicatasMeta > 0 ? (stats.totalCrediario / stats.duplicatasMeta) * 100 : 0).toFixed(0)}%
                  </span>
                </div>

                <div>
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wide block">
                    Meta Diária Necessária
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5 min-w-0">
                    <h4 className="text-xl sm:text-2xl font-black text-purple-900 font-mono tracking-tight truncate">
                      {formatCurrency(workingDaysAnalysis.duplicatasRequiredDaily)}
                    </h4>
                    <span className="text-xs font-bold text-slate-400 shrink-0">/dia</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/50 grid grid-cols-2 gap-2 text-[10px]">
                <div className="min-w-0">
                  <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Meta Mês:</span>
                  <span className="font-black text-slate-800 font-mono truncate block">{formatCurrency(stats.duplicatasMeta)}</span>
                </div>
                <div className="min-w-0">
                  <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Realizado:</span>
                  <span className="font-black text-purple-600 font-mono truncate block">{formatCurrency(stats.totalCrediario)}</span>
                </div>
              </div>
            </motion.div>

            {/* Card 3: Recebimentos */}
            <motion.div 
              layout
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
              className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/60 space-y-3 relative overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-all shadow-3xs hover:shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 flex items-center gap-1 min-w-0 truncate">
                    <Coins className="w-3.5 h-3.5 shrink-0" /> Recebimentos
                  </span>
                  <span className="text-[9px] font-black bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-mono shrink-0">
                    {(stats.recebimentosMeta > 0 ? (stats.totalRecebido / stats.recebimentosMeta) * 100 : 0).toFixed(0)}%
                  </span>
                </div>

                <div>
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wide block">
                    Meta Diária Necessária
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5 min-w-0">
                    <h4 className="text-xl sm:text-2xl font-black text-emerald-900 font-mono tracking-tight truncate">
                      {formatCurrency(workingDaysAnalysis.recebimentosRequiredDaily)}
                    </h4>
                    <span className="text-xs font-bold text-slate-400 shrink-0">/dia</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/50 grid grid-cols-2 gap-2 text-[10px]">
                <div className="min-w-0">
                  <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Meta Mês:</span>
                  <span className="font-black text-slate-800 font-mono truncate block">{formatCurrency(stats.recebimentosMeta)}</span>
                </div>
                <div className="min-w-0">
                  <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Realizado:</span>
                  <span className="font-black text-emerald-600 font-mono truncate block">{formatCurrency(stats.totalRecebido)}</span>
                </div>
              </div>
            </motion.div>

          </div>

          {/* Projeção Inteligente de Fechamento do Mês (Pacing Analysis) */}
          <motion.div 
            layout
            className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-900 text-white p-3.5 sm:p-4 rounded-2xl shadow-xs"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`p-2 rounded-xl text-white shrink-0 ${
                workingDaysAnalysis.projectionPctOfGoal >= 100 ? 'bg-emerald-500' :
                workingDaysAnalysis.projectionPctOfGoal >= 85 ? 'bg-amber-500' :
                'bg-rose-500'
              }`}>
                <Zap className="w-4 h-4 fill-current" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black tracking-tight text-slate-100">Projeção Inteligente de Fechamento do Mês</span>
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                    workingDaysAnalysis.projectionPctOfGoal >= 100 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                    workingDaysAnalysis.projectionPctOfGoal >= 85 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                    'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  }`}>
                    {workingDaysAnalysis.projectionPctOfGoal >= 100 ? '🚀 Acelerado (Superando Meta)' : workingDaysAnalysis.projectionPctOfGoal >= 85 ? '🎯 No Ritmo da Meta' : '⚠️ Em Risco de Ficar Abaixo'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium mt-0.5 leading-relaxed">
                  Manter a média atual dos últimos <strong>{workingDaysAnalysis.passedDaysCount} dias úteis</strong> ({formatCurrency(workingDaysAnalysis.dailyAverage)}/dia) levará o fechamento a <strong className="text-white font-mono">{formatCurrency(workingDaysAnalysis.projectedSales)}</strong> ({workingDaysAnalysis.projectionPctOfGoal.toFixed(1)}% da meta).
                </p>
              </div>
            </div>

            <div className="text-right shrink-0 w-full sm:w-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-800 flex sm:block justify-between items-center">
              <span className="text-[9px] text-slate-400 font-bold uppercase block">Previsão Final Mês</span>
              <span className="text-base sm:text-lg font-black text-indigo-300 font-mono">{formatCurrency(workingDaysAnalysis.projectedSales)}</span>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* Modern High Contrast Key Performance Indicators */}
      <AnimatePresence mode="wait">
        <motion.div 
          key={`kpi-${mesSelecionado}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          
          {/* KPI 1: Faturamento com Gráfico de Crediário vs À Vista */}
          <motion.div 
            layout
            whileHover={{ y: -3, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
            className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Desempenho de Vendas</span>
                <span className="p-2 rounded-xl bg-blue-50 text-blue-600 transition-transform group-hover:scale-105">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              
              <div className="grid grid-cols-1 xs:grid-cols-12 gap-4 items-center">
                {/* Value and Label column */}
                <div className="xs:col-span-7 space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">Total Vendido Vendedores</span>
                  <h4 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-mono">
                    {formatCurrency(stats.totalVendas)}
                  </h4>
                  <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                    Total acumulado de vendas realizadas pela equipe no mês comercial.
                  </p>
                </div>

                {/* Elegant larger Circular Donut Gauge column */}
                <div className="xs:col-span-5 flex flex-col items-center xs:items-end justify-center shrink-0">
                  <div className="flex items-center gap-4 bg-slate-50/50 p-3 rounded-2xl border border-slate-100 w-full xs:w-auto">
                    <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 64 64">
                        {/* Circle representing À Vista (base color) */}
                        <circle
                          cx="32"
                          cy="32"
                          r="24"
                          className="stroke-amber-400"
                          strokeWidth="6"
                          fill="transparent"
                        />
                        {/* Circle representing Crediário (active dynamic segment overlay) */}
                        <motion.circle
                          cx="32"
                          cy="32"
                          r="24"
                          className="stroke-indigo-600"
                          strokeWidth="6"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 24}
                          initial={{ strokeDashoffset: 2 * Math.PI * 24 }}
                          animate={{ strokeDashoffset: 2 * Math.PI * 24 * (1 - Math.min(stats.pctCrediario, 100) / 100) }}
                          transition={{ duration: 1, ease: 'easeOut' }}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute text-center flex flex-col justify-center items-center">
                        <span className="text-xs font-black text-slate-800 font-mono leading-none">
                          {stats.pctCrediario.toFixed(0)}%
                        </span>
                        <span className="text-[7px] text-slate-400 font-bold uppercase tracking-tighter mt-0.5">
                          Crediário
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-[10px] space-y-1.5 shrink-0">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-indigo-600 inline-block shrink-0" />
                          <span className="font-extrabold text-slate-700">Crediário</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono ml-3.5 block">
                          {stats.pctCrediario.toFixed(0)}%
                        </span>
                      </div>
                      
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-amber-400 inline-block shrink-0" />
                          <span className="font-extrabold text-slate-700">À Vista</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono ml-3.5 block">
                          {stats.pctAVista.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* KPI 2: Recebimentos & Comissão do Gerente */}
          <motion.div 
            layout
            whileHover={{ y: -3, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
            className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col justify-between"
          >
            <div className="flex justify-between items-start">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Recebimentos & Comissão</span>
              <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 transition-transform group-hover:scale-105">
                <Coins className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-4 space-y-3">
              <div className="space-y-0.5">
                <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">Total Recebido</span>
                <h4 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-mono">
                  {formatCurrency(stats.totalRecebido)}
                </h4>
              </div>
              
              <div className="pt-2 border-t border-dashed border-slate-100 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Minha Comissão (0.34%)</span>
                  <span className="text-[9px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md font-black">
                    +0.34%
                  </span>
                </div>
                <h5 className="text-lg font-black text-emerald-600 tracking-tight font-mono">
                  {formatCurrency(stats.totalRecebido * 0.0034)}
                </h5>
                <p className="text-[8px] text-slate-400 font-medium leading-tight">
                  Simulação de comissão baseada em faturamentos recebidos e baixados.
                </p>
              </div>
            </div>
          </motion.div>

          {/* KPI 4: Meta Progresso */}
          <motion.div 
            layout
            whileHover={{ y: -3, transition: { type: 'spring', stiffness: 400, damping: 25 } }}
            className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col justify-between"
          >
            <div className="flex justify-between items-start">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Meta dos Vendedores</span>
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 transition-transform group-hover:scale-105">
                <Target className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-4 space-y-1">
              <h4 className="text-lg sm:text-xl font-black text-indigo-700 tracking-tight font-mono">
                {stats.percentMeta.toFixed(0)}%
              </h4>
              <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wide">
                Alvo: {formatCurrency(stats.totalMeta)}
              </span>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* Gráfico Comparativo dos Últimos 3 Meses */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`chart-3months-${mesSelecionado}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="bg-white rounded-2xl sm:rounded-[28px] p-4 sm:p-6 border border-slate-200 shadow-sm space-y-5"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
                  <BarChart3 className="w-4 h-4 text-indigo-600" />
                </span>
                <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                  Comparativo de Vendas (Últimos 3 Meses)
                </h3>
              </div>
              <p className="text-slate-400 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                Evolução do faturamento: <span className="text-indigo-600 font-black">{last3MonthsData[0]?.shortLabel || ''}</span> até <span className="text-indigo-600 font-black">{last3MonthsData[2]?.shortLabel || ''}</span>
              </p>
            </div>

            {/* Filter mode pills */}
            <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/50 self-stretch sm:self-auto justify-center">
              <button
                type="button"
                onClick={() => setChartMode('vendasMeta')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                  chartMode === 'vendasMeta'
                    ? 'bg-white text-indigo-700 shadow-2xs border border-slate-200/40'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Vendas vs Meta
              </button>
              <button
                type="button"
                onClick={() => setChartMode('vendasRecebido')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                  chartMode === 'vendasRecebido'
                    ? 'bg-white text-indigo-700 shadow-2xs border border-slate-200/40'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Vendas vs Recebido
              </button>
              <button
                type="button"
                onClick={() => setChartMode('todos')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                  chartMode === 'todos'
                    ? 'bg-white text-indigo-700 shadow-2xs border border-slate-200/40'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Visão Completa
              </button>
            </div>
          </div>

          {/* 3 Summary Cards for each Month */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {last3MonthsData.map((m, idx) => (
              <motion.div
                key={m.mesKey}
                onClick={() => setMesSelecionado(m.mesKey)}
                whileHover={{ y: -2 }}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden ${
                  m.isCurrentMonth
                    ? 'bg-indigo-50/70 border-indigo-200/80 shadow-2xs ring-2 ring-indigo-500/20'
                    : 'bg-slate-50/70 border-slate-200/70 hover:border-slate-300'
                }`}
              >
                <div className="flex justify-between items-center mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[11px] font-black uppercase ${m.isCurrentMonth ? 'text-indigo-900' : 'text-slate-700'}`}>
                      {m.label} ({m.shortLabel.split('/')[1]})
                    </span>
                    {m.isCurrentMonth && (
                      <span className="bg-indigo-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                        Atual
                      </span>
                    )}
                  </div>

                  {idx > 0 && m.growthPct !== 0 && (
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-0.5 ${
                      m.growthPct >= 0 
                        ? 'bg-emerald-100 text-emerald-800' 
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {m.growthPct >= 0 ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                      {m.growthPct >= 0 ? '+' : ''}{m.growthPct.toFixed(1)}%
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wide block">Total Vendido</span>
                  <div className="text-lg sm:text-xl font-black font-mono text-slate-900">
                    {formatCurrency(m.totalVendas)}
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex justify-between items-center text-[10px]">
                  <span className="text-slate-400 font-medium">
                    Meta: <strong className="text-slate-700 font-mono">{formatCurrency(m.storeGoal)}</strong>
                  </span>
                  <span className={`font-black font-mono ${
                    m.percentMeta >= 100 ? 'text-emerald-600' : m.percentMeta >= 80 ? 'text-indigo-600' : 'text-amber-600'
                  }`}>
                    {m.percentMeta.toFixed(0)}%
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Pure React Custom Interactive Bar Chart */}
          {(() => {
            const chartMax = Math.max(
              ...last3MonthsData.flatMap(m => [m.totalVendas, m.storeGoal, m.totalRecebido]),
              10000
            ) * 1.15;

            return (
              <div className="pt-4 space-y-3">
                {/* Visual Chart Bars Container */}
                <div className="relative h-[220px] w-full bg-slate-50/50 rounded-2xl border border-slate-100 p-4 flex flex-col justify-between overflow-hidden">
                  {/* Horizontal Grid lines */}
                  <div className="absolute inset-x-0 top-4 bottom-8 flex flex-col justify-between pointer-events-none px-4">
                    {[1, 0.75, 0.5, 0.25, 0].map((ratio, i) => (
                      <div key={i} className="flex items-center gap-2 w-full">
                        <span className="text-[9px] font-mono font-bold text-slate-400 w-12 text-right shrink-0">
                          {ratio === 0 ? 'R$ 0' : ratio >= 1 ? `R$ ${(chartMax / 1000).toFixed(0)}k` : `R$ ${((chartMax * ratio) / 1000).toFixed(0)}k`}
                        </span>
                        <div className="h-px bg-slate-200/60 w-full" />
                      </div>
                    ))}
                  </div>

                  {/* Columns for the 3 Months */}
                  <div className="relative z-10 h-full pl-14 pr-2 flex items-end justify-around gap-2 sm:gap-6 pt-2">
                    {last3MonthsData.map((m) => {
                      const vendasPct = Math.min((m.totalVendas / chartMax) * 100, 100);
                      const goalPct = Math.min((m.storeGoal / chartMax) * 100, 100);
                      const recebidoPct = Math.min((m.totalRecebido / chartMax) * 100, 100);

                      const showRecebido = chartMode === 'vendasRecebido' || chartMode === 'todos';
                      const showGoal = chartMode === 'vendasMeta' || chartMode === 'todos';

                      return (
                        <div 
                          key={m.mesKey} 
                          onClick={() => setMesSelecionado(m.mesKey)}
                          className="group relative flex-1 h-full flex flex-col justify-end items-center cursor-pointer"
                        >
                          {/* Floating Tooltip on Hover */}
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute -top-16 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] p-2.5 rounded-xl shadow-xl border border-slate-700 pointer-events-none z-30 whitespace-nowrap space-y-1 font-mono">
                            <div className="font-bold font-sans text-indigo-300 border-b border-slate-800 pb-0.5">
                              {m.label} ({m.shortLabel})
                            </div>
                            <div className="flex justify-between gap-3">
                              <span className="text-slate-300">Vendas:</span>
                              <strong className="text-indigo-400">{formatCurrency(m.totalVendas)}</strong>
                            </div>
                            <div className="flex justify-between gap-3">
                              <span className="text-slate-300">Meta:</span>
                              <strong className="text-amber-400">{formatCurrency(m.storeGoal)}</strong>
                            </div>
                            <div className="flex justify-between gap-3">
                              <span className="text-slate-300">Recebido:</span>
                              <strong className="text-emerald-400">{formatCurrency(m.totalRecebido)}</strong>
                            </div>
                          </div>

                          {/* Goal Line Indicator */}
                          {showGoal && (
                            <div 
                              className="absolute inset-x-0 border-t-2 border-dashed border-amber-500 z-20 flex justify-center transition-all duration-300"
                              style={{ bottom: `${goalPct}%` }}
                            >
                              <span className="bg-amber-500 text-slate-950 font-black text-[8px] px-1.5 py-0.2 rounded-full font-mono -translate-y-1/2 shadow-2xs">
                                Meta
                              </span>
                            </div>
                          )}

                          {/* Bars Container */}
                          <div className="w-full max-w-[80px] flex items-end justify-center gap-1.5 h-full pb-1">
                            {/* Vendas Bar */}
                            <div className="flex-1 flex flex-col items-center h-full justify-end">
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: `${vendasPct}%` }}
                                transition={{ duration: 0.6, ease: 'easeOut' }}
                                className={`w-full rounded-t-lg transition-all relative group-hover:brightness-110 ${
                                  m.isCurrentMonth
                                    ? 'bg-gradient-to-t from-indigo-700 to-indigo-500 shadow-md shadow-indigo-500/20'
                                    : 'bg-gradient-to-t from-indigo-400 to-indigo-300'
                                }`}
                              >
                                {vendasPct > 15 && (
                                  <span className="text-[9px] font-black font-mono text-white text-center block pt-1 px-0.5 truncate">
                                    {formatCurrency(m.totalVendas).split(',')[0]}
                                  </span>
                                )}
                              </motion.div>
                            </div>

                            {/* Recebido Bar */}
                            {showRecebido && (
                              <div className="flex-1 flex flex-col items-center h-full justify-end">
                                <motion.div
                                  initial={{ height: 0 }}
                                  animate={{ height: `${recebidoPct}%` }}
                                  transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
                                  className="w-full bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-lg transition-all group-hover:brightness-110 shadow-md shadow-emerald-500/20"
                                >
                                  {recebidoPct > 15 && (
                                    <span className="text-[9px] font-black font-mono text-white text-center block pt-1 px-0.5 truncate">
                                      {formatCurrency(m.totalRecebido).split(',')[0]}
                                    </span>
                                  )}
                                </motion.div>
                              </div>
                            )}
                          </div>

                          {/* X-Axis Month Label */}
                          <div className="pt-2 text-center">
                            <span className={`text-[11px] font-black block font-sans ${m.isCurrentMonth ? 'text-indigo-600 font-extrabold' : 'text-slate-600'}`}>
                              {m.shortLabel}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Legend Footer */}
                <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 pt-1 text-[11px] font-bold text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-md bg-indigo-600 inline-block shrink-0 shadow-2xs" />
                    <span>Vendas Realizadas</span>
                  </div>
                  {(chartMode === 'vendasMeta' || chartMode === 'todos') && (
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-0 border-t-2 border-dashed border-amber-500 inline-block shrink-0" />
                      <span>Meta de Vendas</span>
                    </div>
                  )}
                  {(chartMode === 'vendasRecebido' || chartMode === 'todos') && (
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-md bg-emerald-500 inline-block shrink-0 shadow-2xs" />
                      <span>Recebimentos</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </motion.div>
      </AnimatePresence>

      {/* Main Analysis Section: Team Ranking Leaderboard & Progress Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Dedicated Seller Ranking */}
        <div className="lg:col-span-2">
          <SellerRanking 
            vendedores={vendedores}
            metas={metas}
            recebimentos={recebimentos}
            mesSelecionado={mesSelecionado}
            diasUteis={workingDaysAnalysis.diasUteisAtuais}
            onNavigateToSellers={() => onNavigateToTab('vendedores')}
          />
        </div>

        {/* Right 1 Col: Channels & Payment Methods Share + Alertas Stack */}
        <div className="flex flex-col gap-6">

          {/* Dynamic circular-ring style Goal Achievement Gauge */}
          <div id="general-achievement-meter" className="bg-white rounded-[32px] border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Progresso da Empresa</span>
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                  <Target className="w-4 h-4" />
                </div>
              </div>

              {/* Circular Gauge visual representation with centered number */}
              <div className="flex justify-center items-center py-2">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="72"
                      cy="72"
                      r="62"
                      className="stroke-slate-100"
                      strokeWidth="10"
                      fill="transparent"
                    />
                    <motion.circle
                      cx="72"
                      cy="72"
                      r="62"
                      className="stroke-indigo-600"
                      strokeWidth="10"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 62}
                      initial={{ strokeDashoffset: 2 * Math.PI * 62 }}
                      animate={{ strokeDashoffset: 2 * Math.PI * 62 * (1 - Math.min(stats.storeProgressPct, 100) / 100) }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <span className="text-2xl font-black text-slate-900 block font-mono">
                      {stats.storeProgressPct.toFixed(0)}%
                    </span>
                    <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider">ATINGIDO</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Faturamento Loja</span>
                <div className="flex justify-center items-baseline gap-1">
                  <h3 className="text-xl font-black text-slate-800 tracking-tight font-mono">
                    {formatCurrency(stats.totalVendas)}
                  </h3>
                  <span className="text-xs font-semibold text-slate-400">
                    / {formatCurrency(stats.storeGoal)}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-xs font-bold">
              <span className="text-slate-400 uppercase tracking-wide text-[10px]">Restante p/ Meta</span>
              <span className="text-slate-800 font-black font-mono">
                {stats.remainingToGoal > 0 ? formatCurrency(stats.remainingToGoal) : 'META CONCLUÍDA! 🎉'}
              </span>
            </div>
          </div>

        </div>

      </div>

      {/* iOS 26 Modal Sheet Overlay for creating custom months */}
      <AnimatePresence>
        {isMonthModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            
            {/* Blurry Backdrop background */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMonthModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />

            {/* iOS Bottom Sheet/Center Modal Frame */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative w-full max-w-md bg-white rounded-[32px] p-6 shadow-2xl border border-slate-150 overflow-hidden z-10 space-y-6"
            >
              
              {/* Header inside modal */}
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <div className="space-y-1">
                  <span className="bg-slate-100 text-slate-800 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    NOVO PERÍODO
                  </span>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">Criar Mês Comercial</h3>
                </div>
                <button
                  onClick={() => setIsMonthModalOpen(false)}
                  className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form definition */}
              <form onSubmit={handleCreateMonthSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">
                    Selecione o Ano e Mês
                  </label>
                  <input
                    type="month"
                    required
                    value={monthInput}
                    onChange={(e) => setMonthInput(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-800 text-sm font-black focus:outline-hidden focus:ring-2 focus:ring-indigo-600 focus:bg-white transition-all"
                  />
                  <p className="text-[10.5px] text-slate-400 leading-normal">
                    Ao criar o novo mês comercial, o sistema registrará automaticamente os dias úteis e metas iniciais padrão para todos os vendedores cadastrados no banco de dados.
                  </p>
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsMonthModalOpen(false)}
                    className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black rounded-2xl transition-all cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-2xl shadow-xs hover:shadow-md transition-all cursor-pointer"
                  >
                    Adicionar Mês
                  </button>
                </div>
              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

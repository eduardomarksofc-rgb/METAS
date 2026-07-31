import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Vendedor, Recebimento, Meta, MetaGeral } from '../types';
import { formatCurrency, formatMonthFull, getDefaultWorkingDays, getWorkingDaysRemaining } from '../utils';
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
  ArrowRight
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
}

export default function DashboardOverview({
  vendedores,
  recebimentos,
  metas,
  metasGerais,
  mesSelecionado,
  setMesSelecionado,
  onNavigateToTab,
  onAddMonth
}: DashboardOverviewProps) {
  
  // Local state for Month Creation Modal
  const [isMonthModalOpen, setIsMonthModalOpen] = useState(false);
  const [monthInput, setMonthInput] = useState('');

  // Extract all unique months from metas & metasGerais to populate the filter
  const mesesDisponiveis = useMemo(() => {
    const meses = new Set<string>();
    metas.forEach(m => meses.add(m.mes));
    metasGerais.forEach(mg => meses.add(mg.mes));
    
    // Sort descending (newest first)
    return Array.from(meses).sort((a, b) => b.localeCompare(a));
  }, [metas, metasGerais]);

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
      
      {/* iOS 26 Inspired Glassmorphic Header */}
      <div id="ios-header-card" className="bg-white p-6 rounded-[32px] border border-slate-200 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative overflow-hidden">
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Metas de Performance
          </h2>
          <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">
            Acompanhamento em tempo real • <span className="text-indigo-600 font-black">{formatMonthFull(mesSelecionado)}</span>
          </p>
        </div>

        {/* Dynamic iOS Horizontal Segment Month Slider with "+" Creator Button */}
        <div className="w-full lg:w-auto flex items-center gap-2 bg-slate-100/70 p-1.5 rounded-2xl border border-slate-200/40">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none max-w-[280px] sm:max-w-[420px] lg:max-w-md py-0.5">
            {mesesDisponiveis.map(m => {
              const isSelected = mesSelecionado === m;
              return (
                <button
                  key={m}
                  onClick={() => setMesSelecionado(m)}
                  className={`relative px-4 py-2 rounded-xl text-xs font-black tracking-tight transition-all duration-200 whitespace-nowrap cursor-pointer ${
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
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer border border-transparent flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Dynamic 3-Pillar Daily Goals Card Bar (Vendas Gerais, Duplicatas, Recebimentos) */}
      <div id="metas-diarias-card" className="bg-white rounded-[28px] p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-amber-50 text-amber-600">
                <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
              </span>
              <h3 className="text-base font-black text-slate-900 tracking-tight">Ritmo Comercial & Metas Diárias</h3>
            </div>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">
              Metas diárias necessárias para os <span className="text-indigo-600 font-black">{workingDaysAnalysis.remainingDaysCount} dias úteis restantes</span> (de {workingDaysAnalysis.totalDaysCount} dias no mês)
            </p>
          </div>

          <div className="flex items-center gap-2 bg-indigo-50/70 border border-indigo-100 text-indigo-700 px-3 py-1.5 rounded-xl text-xs font-black shrink-0">
            <Calendar className="w-3.5 h-3.5" />
            <span>{workingDaysAnalysis.remainingDaysCount} dias restantes</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          
          {/* Card 1: Vendas Gerais */}
          <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/60 space-y-3 relative overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" /> Vendas Gerais (Loja)
                </span>
                <span className="text-[9px] font-black bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-mono">
                  {(stats.storeGoal > 0 ? (stats.totalVendas / stats.storeGoal) * 100 : 0).toFixed(0)}%
                </span>
              </div>

              <div>
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wide block">
                  Meta Diária Necessária
                </span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <h4 className="text-2xl font-black text-indigo-900 font-mono tracking-tight">
                    {formatCurrency(workingDaysAnalysis.remainingRequiredDaily)}
                  </h4>
                  <span className="text-xs font-bold text-slate-400">/dia</span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/50 grid grid-cols-2 gap-2 text-[10px]">
              <div>
                <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Meta Mês:</span>
                <span className="font-black text-slate-800 font-mono">{formatCurrency(stats.storeGoal)}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Realizado:</span>
                <span className="font-black text-indigo-600 font-mono">{formatCurrency(stats.totalVendas)}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Vendas em Duplicata (Crediário) */}
          <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/60 space-y-3 relative overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-600 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5" /> Duplicatas (Crediário)
                </span>
                <span className="text-[9px] font-black bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-mono">
                  {(stats.duplicatasMeta > 0 ? (stats.totalCrediario / stats.duplicatasMeta) * 100 : 0).toFixed(0)}%
                </span>
              </div>

              <div>
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wide block">
                  Meta Diária Necessária
                </span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <h4 className="text-2xl font-black text-purple-900 font-mono tracking-tight">
                    {formatCurrency(workingDaysAnalysis.duplicatasRequiredDaily)}
                  </h4>
                  <span className="text-xs font-bold text-slate-400">/dia</span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/50 grid grid-cols-2 gap-2 text-[10px]">
              <div>
                <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Meta Mês:</span>
                <span className="font-black text-slate-800 font-mono">{formatCurrency(stats.duplicatasMeta)}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Realizado:</span>
                <span className="font-black text-purple-600 font-mono">{formatCurrency(stats.totalCrediario)}</span>
              </div>
            </div>
          </div>

          {/* Card 3: Recebimentos */}
          <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/60 space-y-3 relative overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-all">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" /> Recebimentos
                </span>
                <span className="text-[9px] font-black bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-mono">
                  {(stats.recebimentosMeta > 0 ? (stats.totalRecebido / stats.recebimentosMeta) * 100 : 0).toFixed(0)}%
                </span>
              </div>

              <div>
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wide block">
                  Meta Diária Necessária
                </span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <h4 className="text-2xl font-black text-emerald-900 font-mono tracking-tight">
                    {formatCurrency(workingDaysAnalysis.recebimentosRequiredDaily)}
                  </h4>
                  <span className="text-xs font-bold text-slate-400">/dia</span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/50 grid grid-cols-2 gap-2 text-[10px]">
              <div>
                <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Meta Mês:</span>
                <span className="font-black text-slate-800 font-mono">{formatCurrency(stats.recebimentosMeta)}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold block uppercase text-[8.5px]">Realizado:</span>
                <span className="font-black text-emerald-600 font-mono">{formatCurrency(stats.totalRecebido)}</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Modern High Contrast Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* KPI 1: Faturamento com Gráfico de Crediário vs À Vista */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col justify-between">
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
        </div>

        {/* KPI 2: Recebimentos & Comissão do Gerente */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col justify-between">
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
        </div>

        {/* KPI 4: Meta Progresso */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 group flex flex-col justify-between">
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
        </div>

      </div>

      {/* Main Analysis Section: Team Ranking Leaderboard vs Analytics Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Team Leaderboard Card */}
        <div className="lg:col-span-2 bg-white rounded-[32px] border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base font-black text-slate-900 tracking-tight">Leaderboard & Eficiência Individual</h3>
                <p className="text-slate-400 text-xs">Acompanhamento e entrega acumulada de cada vendedor no período</p>
              </div>
              <span className="p-2 rounded-xl bg-slate-50 border border-slate-100 text-slate-500">
                <Award className="w-5 h-5" />
              </span>
            </div>

            <div className="space-y-3 pt-1">
              {rankingVendedores.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs font-medium">
                  <User className="w-8 h-8 text-slate-200 mx-auto mb-2 animate-bounce" />
                  <span>Nenhuma meta de faturamento cadastrada para este mês.</span>
                </div>
              ) : (
                rankingVendedores.map(({ vendedor, vendasVal, metaVal, percentMeta, pctAVista, pctCrediario, canals }, index) => {
                  const isMet = percentMeta >= 100;
                  
                  // Top 3 badges
                  let positionBadge;
                  if (index === 0 && vendasVal > 0) {
                    positionBadge = <span className="text-sm">🥇</span>;
                  } else if (index === 1 && vendasVal > 0) {
                    positionBadge = <span className="text-sm">🥈</span>;
                  } else if (index === 2 && vendasVal > 0) {
                    positionBadge = <span className="text-sm">🥉</span>;
                  } else {
                    positionBadge = <span className="text-[10px] font-bold text-slate-400 font-mono">#{index + 1}</span>;
                  }

                  const hasVendas = vendasVal > 0;
                  const crediarioFocoAlcancado = pctCrediario >= pctAVista;

                  // Combined Visual split progress bar
                  const displayPercent = Math.min(percentMeta, 100);

                  return (
                    <div key={vendedor.id} className="group bg-slate-50/40 p-2.5 rounded-xl border border-slate-100/50 flex flex-col gap-2.5 transition-all hover:bg-slate-50">
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-5 text-center shrink-0">
                            {positionBadge}
                          </div>
                          
                          <div className="relative shrink-0">
                            <div 
                              className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black text-white shadow-xs"
                              style={{ 
                                background: `linear-gradient(135deg, ${vendedor.cor}, ${vendedor.cor}cc)` 
                              }}
                            >
                              {vendedor.avatar || vendedor.nome.substring(0,2).toUpperCase()}
                            </div>
                            {isMet && (
                              <span className="absolute -top-0.5 -right-0.5 bg-amber-500 text-white rounded-full p-0.5 shadow-md border border-white">
                                <Flame className="w-2 h-2 fill-white" />
                              </span>
                            )}
                          </div>
                          
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="text-xs font-black text-slate-800 truncate leading-none">{vendedor.nome}</h4>
                              {canals.includes('Online') ? (
                                <span className="text-cyan-600 text-[7px] font-bold bg-cyan-50/70 px-1 py-0.2 rounded uppercase tracking-wider">ON</span>
                              ) : (
                                <span className="text-indigo-600 text-[7px] font-bold bg-indigo-50/70 px-1 py-0.2 rounded uppercase tracking-wider">LOJA</span>
                              )}
                            </div>
                            <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wide block mt-0.5">
                              Meta: <span className="text-slate-500 font-bold font-mono">{formatCurrency(metaVal)}</span>
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-slate-900 block font-mono">
                            {formatCurrency(vendasVal)}
                          </span>
                          <span className={`text-[9.5px] font-black ${isMet ? 'text-emerald-600' : 'text-slate-400'} font-mono block`}>
                            {percentMeta.toFixed(0)}% batido
                          </span>
                        </div>
                      </div>

                      {/* Compact Split info and Progress bar */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[8px] font-bold uppercase tracking-wider text-slate-400">
                          <span className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                            <span className={`font-mono text-slate-600 ${crediarioFocoAlcancado && hasVendas ? 'text-indigo-600 font-black' : ''}`}>
                              Crediário: {pctCrediario.toFixed(0)}%
                            </span>
                            {crediarioFocoAlcancado && hasVendas && (
                              <span className="text-[8px] text-indigo-500 shrink-0">🎯</span>
                            )}
                          </span>
                          
                          <span className="flex items-center gap-1">
                            <span className={`font-mono text-slate-500 ${!crediarioFocoAlcancado && hasVendas ? 'text-amber-500 font-black' : ''}`}>
                              À Vista: {pctAVista.toFixed(0)}%
                            </span>
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          </span>
                        </div>

                        {/* Combined progress bar showing split of realized meta */}
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden flex">
                          {hasVendas ? (
                            <>
                              <div 
                                className="h-full bg-indigo-600 transition-all duration-500"
                                style={{ width: `${displayPercent * (pctCrediario / 100)}%` }}
                              />
                              <div 
                                className="h-full bg-amber-400 transition-all duration-500"
                                style={{ width: `${displayPercent * (pctAVista / 100)}%` }}
                              />
                            </>
                          ) : (
                            <div className="w-full h-full bg-slate-100" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-4 items-center justify-between">
            <p className="text-[11px] text-slate-400 font-medium text-center sm:text-left leading-relaxed">
              Deseja modificar as metas individuais de seus colaboradores ou adicionar uma nova venda diária?
            </p>
            <button 
              onClick={() => onNavigateToTab('vendedores')}
              className="w-full sm:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center justify-center gap-1 shrink-0"
            >
              Acessar Colaboradores
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Channels & Payment Methods Share + Alertas Stack */}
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

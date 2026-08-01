import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Vendedor, Meta, Recebimento } from '../types';
import { formatCurrency, formatMonthFull, getWorkingDaysRemaining, getDefaultWorkingDays } from '../utils';
import { 
  Trophy, 
  Crown, 
  Medal, 
  Flame, 
  TrendingUp, 
  Target, 
  Sparkles, 
  Award, 
  ChevronDown, 
  ChevronUp, 
  MessageSquare,
  Smartphone,
  Building2,
  AlertTriangle,
  Zap,
  CheckCircle2
} from 'lucide-react';

export interface SellerRankingItem {
  vendedor: Vendedor;
  vendasVal: number;
  recebimentosVal: number;
  metaVal: number;
  aVistaVal: number;
  crediarioVal: number;
  pctAVista: number;
  pctCrediario: number;
  percentMeta: number;
  canals: string[];
}

interface SellerRankingProps {
  vendedores: Vendedor[];
  metas: Meta[];
  recebimentos: Recebimento[];
  mesSelecionado: string;
  diasUteis?: string[];
  onNavigateToSellers?: () => void;
}

type SortOption = 'percentMeta' | 'vendasVal' | 'crediarioVal';

export default function SellerRanking({
  vendedores,
  metas,
  recebimentos,
  mesSelecionado,
  diasUteis,
  onNavigateToSellers
}: SellerRankingProps) {
  const [sortBy, setSortBy] = useState<SortOption>('percentMeta');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Consolidate salesperson performance for selected month
  const sellerStats = useMemo(() => {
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

    const items: SellerRankingItem[] = Array.from(map.values()).map(item => {
      const percentMeta = item.metaVal > 0 ? (item.vendasVal / item.metaVal) * 100 : 0;
      const totalMix = item.aVistaVal + item.crediarioVal;
      const pctAVista = totalMix > 0 ? (item.aVistaVal / totalMix) * 100 : 0;
      const pctCrediario = totalMix > 0 ? (item.crediarioVal / totalMix) * 100 : 0;

      return {
        vendedor: item.vendedor,
        vendasVal: item.vendasVal,
        recebimentosVal: item.recebimentosVal,
        metaVal: item.metaVal,
        aVistaVal: item.aVistaVal,
        crediarioVal: item.crediarioVal,
        pctAVista,
        pctCrediario,
        percentMeta,
        canals: item.canals
      };
    });

    // Sort according to active sort option (Default: percentMeta descending)
    return items.sort((a, b) => {
      if (sortBy === 'percentMeta') {
        if (b.percentMeta !== a.percentMeta) return b.percentMeta - a.percentMeta;
        return b.vendasVal - a.vendasVal;
      }
      if (sortBy === 'vendasVal') {
        return b.vendasVal - a.vendasVal;
      }
      if (sortBy === 'crediarioVal') {
        return b.crediarioVal - a.crediarioVal;
      }
      return 0;
    });
  }, [vendedores, metas, recebimentos, mesSelecionado, sortBy]);

  // Working days remaining for daily goal target calculation
  const remainingDays = useMemo(() => {
    const activeWorkingDays = diasUteis || getDefaultWorkingDays(mesSelecionado);
    return getWorkingDaysRemaining(activeWorkingDays, mesSelecionado).length;
  }, [diasUteis, mesSelecionado]);

  // Top 3 Podium Vendedores
  const podiumTop3 = useMemo(() => {
    return sellerStats.slice(0, 3);
  }, [sellerStats]);

  const toggleExpand = (id: string) => {
    setExpandedId(prev => prev === id ? null : id);
  };

  const getRankBadge = (index: number) => {
    if (index === 0) {
      return {
        label: '1º Lugar',
        bg: 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-amber-950 border-amber-300 shadow-amber-200/50',
        icon: <Crown className="w-4 h-4 text-amber-900 fill-amber-300 animate-bounce" />,
        ringColor: '#f59e0b',
        glow: 'shadow-lg shadow-amber-500/15 border-amber-300'
      };
    }
    if (index === 1) {
      return {
        label: '2º Lugar',
        bg: 'bg-gradient-to-r from-slate-200 via-slate-300 to-slate-400 text-slate-800 border-slate-300',
        icon: <Medal className="w-4 h-4 text-slate-700 fill-slate-200" />,
        ringColor: '#94a3b8',
        glow: 'border-slate-300'
      };
    }
    if (index === 2) {
      return {
        label: '3º Lugar',
        bg: 'bg-gradient-to-r from-amber-600/80 via-amber-700/80 to-amber-800/80 text-white border-amber-600',
        icon: <Award className="w-4 h-4 text-amber-100 fill-amber-500" />,
        ringColor: '#b45309',
        glow: 'border-amber-200'
      };
    }
    return {
      label: `${index + 1}º`,
      bg: 'bg-slate-100 text-slate-600 border-slate-200',
      icon: null,
      ringColor: '#cbd5e1',
      glow: 'border-slate-200'
    };
  };

  const getProgressColor = (pct: number) => {
    if (pct >= 100) return { bar: 'bg-gradient-to-r from-emerald-500 to-teal-400', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    if (pct >= 80) return { bar: 'bg-gradient-to-r from-indigo-500 to-blue-500', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    if (pct >= 50) return { bar: 'bg-gradient-to-r from-blue-500 to-cyan-500', badge: 'bg-blue-50 text-blue-700 border-blue-200' };
    return { bar: 'bg-gradient-to-r from-amber-500 to-rose-400', badge: 'bg-amber-50 text-amber-700 border-amber-200' };
  };

  const buildWhatsAppUrl = (item: SellerRankingItem) => {
    const falta = Math.max(0, item.metaVal - item.vendasVal);
    const dailyNeeded = remainingDays > 0 ? (falta / remainingDays) : 0;
    const isGoalHit = item.percentMeta >= 100;

    let msg = `📊 *RESUMO DE PERFORMANCE - ${item.vendedor.nome.toUpperCase()}*\n`;
    msg += `🗓️ Mês: ${formatMonthFull(mesSelecionado)}\n\n`;
    msg += `🎯 *Meta do Mês:* ${formatCurrency(item.metaVal)}\n`;
    msg += `💰 *Vendido:* ${formatCurrency(item.vendasVal)} (${item.percentMeta.toFixed(1)}%)\n`;
    
    if (isGoalHit) {
      msg += `🎉 *PARABÉNS! SUA META JÁ FOI BATIDA!* 🚀\n`;
    } else {
      msg += `📉 *Falta para a Meta:* ${formatCurrency(falta)}\n`;
      if (remainingDays > 0) {
        msg += `⚡ *Meta Diária Necessária (${remainingDays} dias restantes):* ${formatCurrency(dailyNeeded)}/dia\n`;
      }
    }

    msg += `\n💳 *Mix de Vendas:*\n`;
    msg += `• À Vista: ${formatCurrency(item.aVistaVal)} (${item.pctAVista.toFixed(0)}%)\n`;
    msg += `• Crediário: ${formatCurrency(item.crediarioVal)} (${item.pctCrediario.toFixed(0)}%)\n`;

    if (item.pctAVista >= 50 && (item.aVistaVal + item.crediarioVal) > 0) {
      msg += `\n💡 *Dica:* Seu % À Vista está em ${item.pctAVista.toFixed(0)}%. Tente ofertar mais o Crediário para equilibrar seu resultado! 💪`;
    } else {
      msg += `\n🔥 Excelente trabalho! Boas vendas! 🚀`;
    }

    const encodedMsg = encodeURIComponent(msg);
    const cleanPhone = item.vendedor.telefone ? item.vendedor.telefone.replace(/\D/g, '') : '';
    if (cleanPhone) {
      return `https://api.whatsapp.com/send?phone=55${cleanPhone}&text=${encodedMsg}`;
    }
    return `https://api.whatsapp.com/send?text=${encodedMsg}`;
  };

  return (
    <div id="ranking-vendedores" className="bg-white rounded-[24px] sm:rounded-[28px] border border-slate-200 shadow-xs overflow-hidden p-4 sm:p-6 space-y-5">
      
      {/* Header section with sort controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-xs shrink-0">
            <Trophy className="w-5 h-5 fill-amber-100" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
              <span>Ranking de Performance</span>
              <span className="text-[11px] font-black bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200 shrink-0">
                {formatMonthFull(mesSelecionado)}
              </span>
            </h3>
            <p className="text-slate-400 text-xs font-semibold">
              Ordenado por % de meta atingida
            </p>
          </div>
        </div>

        {/* Sort selector pill tabs */}
        <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/60 w-full sm:w-auto">
          <button
            onClick={() => setSortBy('percentMeta')}
            className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1 ${
              sortBy === 'percentMeta'
                ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/60'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Target className="w-3.5 h-3.5 shrink-0" />
            <span>% Meta</span>
          </button>

          <button
            onClick={() => setSortBy('vendasVal')}
            className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1 ${
              sortBy === 'vendasVal'
                ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/60'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span>Vendas</span>
          </button>

          <button
            onClick={() => setSortBy('crediarioVal')}
            className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1 ${
              sortBy === 'crediarioVal'
                ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/60'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>Crediário</span>
          </button>
        </div>
      </div>

      {sellerStats.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-sm font-medium bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          Nenhum vendedor cadastrado ou meta definida para o mês selecionado.
        </div>
      ) : (
        <>
          {/* Top 3 Visual Podium Cards */}
          {podiumTop3.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {podiumTop3.map((item, idx) => {
                const rankInfo = getRankBadge(idx);
                const progress = getProgressColor(item.percentMeta);
                const faltaVal = Math.max(0, item.metaVal - item.vendasVal);
                const isGoalHit = item.percentMeta >= 100;

                return (
                  <motion.div
                    key={item.vendedor.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 25, delay: idx * 0.05 }}
                    className={`relative bg-gradient-to-b from-white to-slate-50/80 rounded-[24px] p-5 border transition-all duration-300 hover:shadow-md flex flex-col justify-between ${rankInfo.glow}`}
                  >
                    {/* Top row: Rank badge & Avatar */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border shadow-2xs ${rankInfo.bg}`}>
                          {rankInfo.icon}
                          <span>{rankInfo.label}</span>
                        </span>

                        {isGoalHit && (
                          <span className="flex items-center gap-1 bg-emerald-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-xs">
                            <Sparkles className="w-3 h-3 fill-white" />
                            <span>META BATIDA</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <div 
                          className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-black text-white shadow-md relative shrink-0"
                          style={{ 
                            backgroundColor: item.vendedor.cor,
                            boxShadow: `0 4px 12px ${item.vendedor.cor}40`
                          }}
                        >
                          {item.vendedor.avatar || item.vendedor.nome.substring(0, 2).toUpperCase()}
                          {isGoalHit && (
                            <span className="absolute -top-1 -right-1 bg-amber-500 text-white p-0.5 rounded-full border border-white">
                              <Flame className="w-3 h-3 fill-white" />
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="text-base font-black text-slate-900 tracking-tight truncate">
                            {item.vendedor.nome}
                          </h4>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
                            <span>{item.vendedor.cargo}</span>
                            <span>•</span>
                            <span className="text-indigo-600 font-black">{item.canals.join(' / ')}</span>
                          </div>
                        </div>
                      </div>

                      {/* Prominent % Meta Badge & Progress Bar */}
                      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 space-y-2 shadow-2xs">
                        <div className="flex justify-between items-baseline">
                          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                            Atingimento da Meta
                          </span>
                          <span className={`text-lg font-black font-mono ${item.percentMeta >= 100 ? 'text-emerald-600' : 'text-indigo-600'}`}>
                            {item.percentMeta.toFixed(1)}%
                          </span>
                        </div>

                        {/* Progress track */}
                        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(item.percentMeta, 100)}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className={`h-full rounded-full ${progress.bar}`}
                          />
                        </div>

                        <div className="flex justify-between items-center text-[10px] font-mono pt-0.5">
                          <span className="font-bold text-slate-700">
                            {formatCurrency(item.vendasVal)}
                          </span>
                          <span className="text-slate-400 font-semibold">
                            de {formatCurrency(item.metaVal)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom breakdown stats */}
                    <div className="pt-3 mt-3 border-t border-slate-150/70 grid grid-cols-2 gap-2 text-[10px]">
                      <div className="bg-slate-50 p-2 rounded-xl border border-slate-100/80 min-w-0">
                        <span className="text-slate-400 font-extrabold block uppercase text-[8px] sm:text-[8.5px] truncate">À Vista</span>
                        <span className="font-black text-emerald-700 font-mono text-[10px] sm:text-xs truncate block">{formatCurrency(item.aVistaVal)}</span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-xl border border-slate-100/80 min-w-0">
                        <span className="text-slate-400 font-extrabold block uppercase text-[8px] sm:text-[8.5px] truncate">Crediário</span>
                        <span className="font-black text-indigo-700 font-mono text-[10px] sm:text-xs truncate block">{formatCurrency(item.crediarioVal)}</span>
                      </div>
                    </div>

                    {/* 1-Click WhatsApp Button */}
                    <a
                      href={buildWhatsAppUrl(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="mt-3 flex items-center justify-center gap-2 py-2.5 px-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black shadow-xs transition-all cursor-pointer active:scale-98 border border-emerald-400/30"
                      title="Enviar resumo de metas e desempenho no WhatsApp do Vendedor"
                    >
                      <MessageSquare className="w-3.5 h-3.5 fill-white shrink-0" />
                      <span className="truncate">Resumo via WhatsApp</span>
                    </a>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Full Interactive Ranking List */}
          <div className="space-y-3 pt-2">
            <div className="flex justify-between items-center px-1">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-slate-400" />
                Classificação Geral ({sellerStats.length} vendedores)
              </h4>
              <span className="text-[10px] font-bold text-slate-400">
                Clique para expandir detalhes
              </span>
            </div>

            <div className="space-y-2">
              {sellerStats.map((item, index) => {
                const rankBadge = getRankBadge(index);
                const isExpanded = expandedId === item.vendedor.id;
                const faltaVal = Math.max(0, item.metaVal - item.vendasVal);
                const isGoalHit = item.percentMeta >= 100;
                const dailyNeeded = remainingDays > 0 ? (faltaVal / remainingDays) : 0;
                const isHighAVista = item.pctAVista >= 50 && (item.aVistaVal + item.crediarioVal) > 0;

                return (
                  <motion.div
                    key={item.vendedor.id}
                    layout
                    className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden ${
                      isExpanded ? 'border-indigo-300 shadow-md ring-2 ring-indigo-500/10' : 'border-slate-200/80 hover:border-slate-300 shadow-xs'
                    }`}
                  >
                    {/* Main List Item Row */}
                    <div
                      onClick={() => toggleExpand(item.vendedor.id)}
                      className="p-4 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-slate-50/50 transition-colors"
                    >
                      {/* Left: Position Rank & Avatar */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 border shadow-2xs ${rankBadge.bg}`}>
                          {index + 1}º
                        </div>

                        <div 
                          className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-black text-white shadow-xs shrink-0"
                          style={{ backgroundColor: item.vendedor.cor }}
                        >
                          {item.vendedor.avatar || item.vendedor.nome.substring(0, 2).toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-sm font-black text-slate-800 tracking-tight truncate">
                              {item.vendedor.nome}
                            </h4>
                            {isGoalHit && (
                              <span className="bg-emerald-100 text-emerald-800 text-[8.5px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0">
                                <Sparkles className="w-2.5 h-2.5 text-emerald-600" /> BATIDA
                              </span>
                            )}
                            {isHighAVista && (
                              <span className="bg-amber-100 text-amber-800 text-[8px] font-extrabold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0" title="À Vista elevado (>= 50%)">
                                <AlertTriangle className="w-2.5 h-2.5 text-amber-600" /> Crediário
                              </span>
                            )}
                          </div>

                          <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide truncate">
                            {item.vendedor.cargo} • <span className="text-slate-500 font-bold">{item.canals.join(' / ')}</span>
                          </p>
                        </div>
                      </div>

                      {/* Middle: Progress & % Meta Pill */}
                      <div className="hidden sm:flex items-center gap-4 flex-1 max-w-xs">
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between text-[10px] font-mono font-bold">
                            <span className="text-slate-500">{formatCurrency(item.vendasVal)}</span>
                            <span className="text-slate-400">/ {formatCurrency(item.metaVal)}</span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(item.percentMeta, 100)}%` }}
                              transition={{ duration: 0.5 }}
                              className={`h-full rounded-full ${getProgressColor(item.percentMeta).bar}`}
                            />
                          </div>
                        </div>

                        <div className={`px-2.5 py-1 rounded-xl text-xs font-black font-mono border shrink-0 ${getProgressColor(item.percentMeta).badge}`}>
                          {item.percentMeta.toFixed(1)}%
                        </div>
                      </div>

                      {/* Right: Mobile % badge & Expand Chevron */}
                      <div className="flex items-center gap-2 shrink-0">
                        <div className={`px-2.5 py-1 rounded-xl text-xs font-black font-mono border ${getProgressColor(item.percentMeta).badge}`}>
                          {item.percentMeta.toFixed(0)}%
                        </div>

                        <div className="p-1 text-slate-400 group-hover:text-slate-700 rounded-lg transition-colors">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>

                    {/* Mobile Progress Bar (Visible only on mobile) */}
                    <div className="sm:hidden px-4 pb-3">
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${Math.min(item.percentMeta, 100)}%` }}
                          className={`h-full rounded-full ${getProgressColor(item.percentMeta).bar}`}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[9px] font-mono text-slate-400 mt-1">
                        <span>Vendido: {formatCurrency(item.vendasVal)}</span>
                        <span>Meta: {formatCurrency(item.metaVal)}</span>
                      </div>
                    </div>

                    {/* Accordion Detail Breakdown */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="border-t border-slate-100 bg-slate-50/60 p-4 space-y-4"
                        >
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                            <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200/60 shadow-2xs min-w-0">
                              <span className="text-[8.5px] sm:text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block truncate">Realizado Mês</span>
                              <p className="text-xs sm:text-sm font-black text-indigo-600 font-mono mt-0.5 truncate">
                                {formatCurrency(item.vendasVal)}
                              </p>
                            </div>

                            <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200/60 shadow-2xs min-w-0">
                              <span className="text-[8.5px] sm:text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block truncate">Meta Prevista</span>
                              <p className="text-xs sm:text-sm font-black text-slate-800 font-mono mt-0.5 truncate">
                                {formatCurrency(item.metaVal)}
                              </p>
                            </div>

                            <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200/60 shadow-2xs min-w-0">
                              <span className="text-[8.5px] sm:text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block truncate">Falta para a Meta</span>
                              <p className="text-xs sm:text-sm font-black text-rose-600 font-mono mt-0.5 truncate">
                                {faltaVal > 0 ? formatCurrency(faltaVal) : 'Meta Concluída! 🎉'}
                              </p>
                            </div>

                            <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200/60 shadow-2xs min-w-0">
                              <span className="text-[8.5px] sm:text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block truncate">Meta Diária Restante</span>
                              <p className="text-xs sm:text-sm font-black text-amber-600 font-mono mt-0.5 truncate">
                                {dailyNeeded > 0 ? `${formatCurrency(dailyNeeded)}/dia` : 'R$ 0,00'}
                              </p>
                            </div>
                          </div>

                          {/* Payment Mix Breakdown */}
                          <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200/60 space-y-2">
                            <div className="flex justify-between items-center text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider gap-2">
                              <span className="text-slate-500 truncate">Mix de Vendas (À Vista vs Crediário)</span>
                              <span className="text-indigo-600 font-bold shrink-0">Ideal 50% / 50%</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50/50 border border-emerald-100 min-w-0 gap-2">
                                <span className="font-bold text-emerald-800 text-[10px] sm:text-[11px] shrink-0">À Vista:</span>
                                <span className="font-black text-emerald-700 font-mono text-[11px] sm:text-xs truncate">
                                  {formatCurrency(item.aVistaVal)} ({item.pctAVista.toFixed(0)}%)
                                </span>
                              </div>

                              <div className="flex items-center justify-between p-2 rounded-lg bg-indigo-50/50 border border-indigo-100 min-w-0 gap-2">
                                <span className="font-bold text-indigo-800 text-[10px] sm:text-[11px] shrink-0">Crediário:</span>
                                <span className="font-black text-indigo-700 font-mono text-[11px] sm:text-xs truncate">
                                  {formatCurrency(item.crediarioVal)} ({item.pctCrediario.toFixed(0)}%)
                                </span>
                              </div>
                            </div>

                            {isHighAVista && (
                              <div className="text-[10px] sm:text-[10.5px] text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200/80 flex items-start gap-1.5 font-medium leading-tight">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                <span>
                                  <strong>Atenção Comercial:</strong> Vendedor com {item.pctAVista.toFixed(0)}% das vendas concentradas em À Vista. Incentive o Crediário!
                                </span>
                              </div>
                            )}

                            <div className="pt-2 flex justify-end">
                              <a
                                href={buildWhatsAppUrl(item)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black shadow-xs transition-all cursor-pointer border border-emerald-400/30"
                              >
                                <MessageSquare className="w-4 h-4 fill-white shrink-0" />
                                <span className="truncate">Enviar Resumo do Vendedor via WhatsApp</span>
                              </a>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

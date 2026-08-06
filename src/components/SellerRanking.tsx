import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Vendedor, Meta, Recebimento } from '../types';
import { 
  formatCurrency, 
  formatMonthFull, 
  getWorkingDaysRemaining, 
  getDefaultWorkingDays,
  calculateTicketMedioBonus,
  calculateCrediarioBonus
} from '../utils';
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
  CheckCircle2,
  Copy,
  Check,
  FileText,
  Send,
  X,
  UserCheck,
  CreditCard,
  Gift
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
  recordDay?: { data: string; formattedDate: string; valor: number } | null;
  clientesAtendidos: number;
  metaTicketMedio: number;
  novosCrediarios: number;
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

  // Record Days Analysis for Store and Sellers
  const recordDaysData = useMemo(() => {
    const storeMap: Record<string, number> = {};
    const sellerMap: Record<string, Record<string, number>> = {};

    const monthRecs = recebimentos.filter(r => r.data.startsWith(mesSelecionado));
    monthRecs.forEach(r => {
      storeMap[r.data] = (storeMap[r.data] || 0) + (r.valor || 0);

      const seller = vendedores.find(v => v.id === r.vendedorId);
      if (seller) {
        const key = seller.nome.trim();
        if (!sellerMap[key]) sellerMap[key] = {};
        sellerMap[key][r.data] = (sellerMap[key][r.data] || 0) + (r.valor || 0);
      }
    });

    let bestStoreDay: { data: string; formattedDate: string; valor: number } | null = null;
    Object.entries(storeMap).forEach(([date, val]) => {
      const numVal = Number(val);
      if (numVal > 0 && (!bestStoreDay || numVal > bestStoreDay.valor)) {
        const [y, m, d] = date.split('-');
        bestStoreDay = { data: date, formattedDate: `${d}/${m}/${y}`, valor: numVal };
      }
    });

    return { bestStoreDay, sellerMap };
  }, [recebimentos, vendedores, mesSelecionado]);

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
      clientesAtendidos: number;
      metaTicketMedio: number;
      novosCrediarios: number;
    }>();

    vendedores.forEach(v => {
      const key = v.nome.trim();
      const vMetaObj = metas.find(m => m.vendedorId === v.id && m.mes === mesSelecionado);
      const vVendas = vMetaObj ? vMetaObj.valorRealizado : 0;
      const vMeta = vMetaObj ? vMetaObj.valorMeta : 0;
      const vAVista = vMetaObj ? (vMetaObj.valorAVista || 0) : 0;
      const vCrediario = vMetaObj ? (vMetaObj.valorCrediario || 0) : 0;
      const vClientes = vMetaObj ? (vMetaObj.clientesAtendidos || 0) : 0;
      const vMetaTM = vMetaObj ? (vMetaObj.metaTicketMedio || 150) : 150;
      const vNovosCreds = vMetaObj ? (vMetaObj.novosCrediarios || 0) : 0;
      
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
          canals: [v.canal || 'Físico'],
          clientesAtendidos: vClientes,
          metaTicketMedio: vMetaTM,
          novosCrediarios: vNovosCreds
        });
      } else {
        const existing = map.get(key)!;
        existing.vendasVal += vVendas;
        existing.recebimentosVal += vRecebimentos;
        existing.metaVal += vMeta;
        existing.aVistaVal += vAVista;
        existing.crediarioVal += vCrediario;
        existing.clientesAtendidos += vClientes;
        existing.novosCrediarios += vNovosCreds;
        if (vMetaTM > 0) existing.metaTicketMedio = vMetaTM;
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

      // Find best day for this seller
      const sellerDailySales = recordDaysData.sellerMap[item.vendedor.nome.trim()] || {};
      let recordDay: { data: string; formattedDate: string; valor: number } | null = null;
      Object.entries(sellerDailySales).forEach(([date, val]) => {
        const numVal = Number(val);
        if (numVal > 0 && (!recordDay || numVal > recordDay.valor)) {
          const [y, m, d] = date.split('-');
          recordDay = { data: date, formattedDate: `${d}/${m}/${y}`, valor: numVal };
        }
      });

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
        canals: item.canals,
        recordDay,
        clientesAtendidos: item.clientesAtendidos,
        metaTicketMedio: item.metaTicketMedio,
        novosCrediarios: item.novosCrediarios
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
  }, [vendedores, metas, recebimentos, mesSelecionado, sortBy, recordDaysData]);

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

  // Seller Report Customization Modal State
  const [selectedSellerForReport, setSelectedSellerForReport] = useState<SellerRankingItem | null>(null);
  const [sellerReportTemplate, setSellerReportTemplate] = useState<'padrao' | 'motivacional' | 'crediario'>('padrao');
  const [customSellerNote, setCustomSellerNote] = useState('');
  const [customSellerYesterdaySale, setCustomSellerYesterdaySale] = useState<number | null>(null);
  const [editableSellerReportText, setEditableSellerReportText] = useState('');
  const [copiedSellerReport, setCopiedSellerReport] = useState(false);

  // Yesterday date calculation (YYYY-MM-DD)
  const yesterdayDateStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  }, []);

  const generateSellerReportText = (
    item: SellerRankingItem,
    template: 'padrao' | 'motivacional' | 'crediario',
    noteStr?: string,
    customOntemVal?: number | null
  ) => {
    const falta = Math.max(0, item.metaVal - item.vendasVal);
    const dailyNeeded = remainingDays > 0 ? (falta / remainingDays) : 0;
    const nomeMes = formatMonthFull(mesSelecionado);

    const sellerIds = vendedores.filter(v => v.nome.trim() === item.vendedor.nome.trim()).map(v => v.id);
    const calculatedOntem = recebimentos
      .filter(r => sellerIds.includes(r.vendedorId) && r.data === yesterdayDateStr)
      .reduce((acc, r) => acc + (r.valor || 0), 0);

    const overrideVal = customOntemVal !== undefined ? customOntemVal : customSellerYesterdaySale;
    const vendidoOntem = overrideVal !== null ? overrideVal : calculatedOntem;

    const isDailyHit = falta <= 0 || (dailyNeeded > 0 && vendidoOntem >= dailyNeeded);
    const emoji = isDailyHit ? '✅' : '😭';

    let msg = '';

    if (template === 'motivacional') {
      msg += `🔥 *ACOMPANHAMENTO DIÁRIO - ${item.vendedor.nome.toUpperCase()}* 🚀\n`;
      msg += `🗓️ Mês: ${nomeMes}\n\n`;
    } else if (template === 'crediario') {
      msg += `💳 *DESEMPENHO CREDIÁRIO & DIÁRIO - ${item.vendedor.nome.toUpperCase()}*\n`;
      msg += `🗓️ Mês: ${nomeMes}\n\n`;
    } else {
      msg += `📊 *RELATÓRIO DIÁRIO DE VENDAS - ${item.vendedor.nome.toUpperCase()}*\n`;
      msg += `🗓️ Mês: ${nomeMes}\n\n`;
    }

    msg += `🎯 *Meta Diária:* ${formatCurrency(dailyNeeded)}/dia\n`;
    msg += `💰 *Vendido Ontem:* ${formatCurrency(vendidoOntem)} ${emoji}\n`;

    if (isDailyHit) {
      msg += `✅ *META DIÁRIA ATINGIDA!*\n`;
    } else {
      msg += `😭 *META DIÁRIA NÃO ATINGIDA*\n`;
    }

    if (falta > 0) {
      msg += `📉 *Falta p/ Meta do Mês:* ${formatCurrency(falta)}\n`;
    } else {
      msg += `🎉 *META DO MÊS BATIDA! PARABÉNS!*\n`;
    }

    if (template === 'crediario') {
      msg += `\n💳 *Mix de Vendas:*\n`;
      msg += `• À Vista: ${formatCurrency(item.aVistaVal)} (${item.pctAVista.toFixed(0)}%)\n`;
      msg += `• Crediário: ${formatCurrency(item.crediarioVal)} (${item.pctCrediario.toFixed(0)}%)\n`;
    }

    // Ticket Médio & Crediário Bonuses
    const tmInfo = calculateTicketMedioBonus(item.vendasVal, item.clientesAtendidos, item.metaTicketMedio);
    const crediarioBonus = calculateCrediarioBonus(item.novosCrediarios);
    const totalExtraBonus = tmInfo.bonus + crediarioBonus;

    msg += `\n🏅 *Métricas de Qualidade & Bonificação:*\n`;
    msg += `• Meta Inicial do Ticket Médio: ${formatCurrency(item.metaTicketMedio)}\n`;
    if (item.clientesAtendidos > 0) {
      msg += `• Ticket Médio Realizado: ${formatCurrency(tmInfo.ticketMedio)} (${item.clientesAtendidos} atendimentos)\n`;
    } else {
      msg += `• Ticket Médio Realizado: R$ 0,00 (0 atendimentos)\n`;
    }
    msg += `• Novos Crediários Abertos: ${item.novosCrediarios} abertura(s)\n`;

    if (totalExtraBonus > 0) {
      msg += `🎁 *Bônus Extra Acumulado:* ${formatCurrency(totalExtraBonus)} 🎉\n`;
      msg += `🚀 *Falta pouco! Continue no foco para garantir e aumentar ainda mais a sua bonificação!*\n`;
    } else {
      if (item.metaTicketMedio > 0 && tmInfo.ticketMedio > 0 && tmInfo.ticketMedio < item.metaTicketMedio) {
        const faltaTM = item.metaTicketMedio - tmInfo.ticketMedio;
        msg += `💪 *Falta pouco!* Faltam apenas ${formatCurrency(faltaTM)} no seu Ticket Médio para liberar a bonificação!\n`;
      } else {
        msg += `💪 *Falta pouco para você atingir os objetivos e garantir a sua bonificação extra!*\n`;
      }
    }

    msg += `\n⚠️ *Lembrete Importante:* Para que as bonificações extras (Ticket Médio e Crediário) sejam liberadas, a LOJA precisa bater as 3 Metas Principais: Venda, Crediário e Recebimento! 🎯\n`;

    const finalNote = noteStr !== undefined ? noteStr : customSellerNote;
    if (finalNote && finalNote.trim()) {
      msg += `\n📌 *Recado do Gerente:*\n${finalNote.trim()}\n`;
    }

    return msg;
  };

  const handleOpenSellerReportModal = (item: SellerRankingItem) => {
    setSelectedSellerForReport(item);
    setCustomSellerNote('');
    setCustomSellerYesterdaySale(null);
    setSellerReportTemplate('padrao');
    setEditableSellerReportText(generateSellerReportText(item, 'padrao', '', null));
  };

  const handleSelectSellerTemplate = (tmpl: 'padrao' | 'motivacional' | 'crediario') => {
    if (!selectedSellerForReport) return;
    setSellerReportTemplate(tmpl);
    setEditableSellerReportText(generateSellerReportText(selectedSellerForReport, tmpl, customSellerNote, customSellerYesterdaySale));
  };

  const handleSellerNoteChange = (note: string) => {
    if (!selectedSellerForReport) return;
    setCustomSellerNote(note);
    setEditableSellerReportText(generateSellerReportText(selectedSellerForReport, sellerReportTemplate, note, customSellerYesterdaySale));
  };

  const handleSellerYesterdaySaleChangeInModal = (val: number) => {
    if (!selectedSellerForReport) return;
    setCustomSellerYesterdaySale(val);
    setEditableSellerReportText(generateSellerReportText(selectedSellerForReport, sellerReportTemplate, customSellerNote, val));
  };

  const handleCopySellerReport = () => {
    navigator.clipboard.writeText(editableSellerReportText);
    setCopiedSellerReport(true);
    setTimeout(() => setCopiedSellerReport(false), 2200);
  };

  const handleSendSellerWhatsApp = () => {
    if (!selectedSellerForReport) return;
    const cleanPhone = selectedSellerForReport.vendedor.telefone ? selectedSellerForReport.vendedor.telefone.replace(/\D/g, '') : '';
    const encodedMsg = encodeURIComponent(editableSellerReportText);
    const url = cleanPhone
      ? `https://api.whatsapp.com/send?phone=55${cleanPhone}&text=${encodedMsg}`
      : `https://api.whatsapp.com/send?text=${encodedMsg}`;
    window.open(url, '_blank');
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

    // Ticket Médio & Crediário Extra Metrics & Bonuses
    const tmInfo = calculateTicketMedioBonus(item.vendasVal, item.clientesAtendidos, item.metaTicketMedio);
    const crediarioBonus = calculateCrediarioBonus(item.novosCrediarios);
    const totalExtraBonus = tmInfo.bonus + crediarioBonus;

    msg += `\n🏅 *Métricas de Qualidade & Bonificação:*\n`;
    msg += `• Meta Inicial do Ticket Médio: ${formatCurrency(item.metaTicketMedio)}\n`;
    if (item.clientesAtendidos > 0) {
      msg += `• Ticket Médio Realizado: ${formatCurrency(tmInfo.ticketMedio)} (${item.clientesAtendidos} atendimentos)\n`;
    } else {
      msg += `• Ticket Médio Realizado: R$ 0,00 (0 atendimentos)\n`;
    }
    msg += `• Novos Crediários Abertos: ${item.novosCrediarios} abertura(s)\n`;

    if (totalExtraBonus > 0) {
      msg += `🎁 *Bônus Extra Acumulado:* ${formatCurrency(totalExtraBonus)} 🎉\n`;
      msg += `🚀 *Falta pouco! Continue no foco para garantir e aumentar ainda mais a sua bonificação!*\n`;
    } else {
      if (item.metaTicketMedio > 0 && tmInfo.ticketMedio > 0 && tmInfo.ticketMedio < item.metaTicketMedio) {
        const faltaTM = item.metaTicketMedio - tmInfo.ticketMedio;
        msg += `💪 *Falta pouco!* Faltam apenas ${formatCurrency(faltaTM)} no seu Ticket Médio para liberar a bonificação!\n`;
      } else {
        msg += `💪 *Falta pouco para você atingir os objetivos e garantir a sua bonificação extra!*\n`;
      }
    }

    msg += `\n⚠️ *Lembrete Importante:* Para que as bonificações extras (Ticket Médio e Crediário) sejam liberadas, a LOJA precisa bater as 3 Metas Principais: Venda, Crediário e Recebimento! 🎯\n`;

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
          {/* Store Record Day Banner */}
          {recordDaysData.bestStoreDay && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 p-3.5 px-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-amber-500 text-white shadow-xs">
                  <Crown className="w-5 h-5 fill-amber-100" />
                </span>
                <div>
                  <span className="text-[10px] font-black text-amber-800 uppercase tracking-wider block">Recorde de Vendas da Loja no Mês</span>
                  <p className="text-xs font-black text-slate-800">
                    O maior dia da loja foi <strong className="text-amber-700">{recordDaysData.bestStoreDay.formattedDate}</strong> com total de <strong className="text-emerald-700">{formatCurrency(recordDaysData.bestStoreDay.valor)}</strong> 🚀
                  </p>
                </div>
              </div>
            </div>
          )}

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
                          {item.recordDay && (
                            <span className="inline-flex items-center gap-1 text-[9.5px] font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/80 mt-1">
                              👑 Recorde: {item.recordDay.formattedDate} ({formatCurrency(item.recordDay.valor)})
                            </span>
                          )}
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

                    {/* Extra Bonuses Pill */}
                    {(() => {
                      const tmInfo = calculateTicketMedioBonus(item.vendasVal, item.clientesAtendidos, item.metaTicketMedio);
                      const credBonus = calculateCrediarioBonus(item.novosCrediarios);
                      const totalExtra = tmInfo.bonus + credBonus;

                      return (
                        <div className="mt-2 bg-amber-50/80 border border-amber-200/80 p-2 rounded-xl text-[9px] flex items-center justify-between">
                          <div className="min-w-0">
                            <span className="font-extrabold text-amber-900 block truncate">
                              Ticket Médio: {formatCurrency(tmInfo.ticketMedio)}
                            </span>
                            <span className="font-semibold text-slate-500 block truncate">
                              Novos Crediários: {item.novosCrediarios}
                            </span>
                          </div>
                          {totalExtra > 0 ? (
                            <span className="bg-emerald-600 text-white font-black text-[9px] px-2 py-1 rounded-lg shrink-0 shadow-3xs">
                              +{formatCurrency(totalExtra)}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-bold text-[8.5px] shrink-0">
                              Sem bônus
                            </span>
                          )}
                        </div>
                      );
                    })()}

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

                          {/* Record Day Banner */}
                          {item.recordDay && (
                            <div className="bg-amber-50/90 border border-amber-200/90 p-2.5 px-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-extrabold text-amber-950 flex items-center gap-1.5">
                                <Crown className="w-4 h-4 text-amber-600 fill-amber-200 shrink-0" />
                                Maior Dia de Vendas no Mês:
                              </span>
                              <span className="font-black text-amber-950 font-mono">
                                Dia {item.recordDay.formattedDate} — <strong className="text-emerald-700">{formatCurrency(item.recordDay.valor)}</strong>
                              </span>
                            </div>
                          )}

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
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenSellerReportModal(item);
                                }}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black shadow-xs transition-all cursor-pointer border border-transparent"
                              >
                                <MessageSquare className="w-4 h-4 shrink-0" />
                                <span className="truncate">Personalizar & Enviar Resumo no WhatsApp</span>
                              </button>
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
      {/* MODAL DE PERSONALIZAÇÃO E ENVIO DO RESUMO DO VENDEDOR */}
      <AnimatePresence>
        {selectedSellerForReport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              className="bg-white rounded-3xl p-5 sm:p-6 shadow-2xl w-full max-w-2xl border border-slate-100 max-h-[92vh] flex flex-col justify-between overflow-hidden"
            >
              {/* Header */}
              <div className="flex justify-between items-start pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="p-1.5 rounded-xl text-white font-bold text-xs shadow-xs"
                      style={{ backgroundColor: selectedSellerForReport.vendedor.cor || '#6366f1' }}
                    >
                      {selectedSellerForReport.vendedor.nome.charAt(0).toUpperCase()}
                    </span>
                    <h3 className="text-lg font-black text-slate-800 tracking-tight">
                      Relatório Individual: {selectedSellerForReport.vendedor.nome}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 font-medium">
                    Personalize o resumo de desempenho, adicione uma dica do gerente e edite antes de enviar.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedSellerForReport(null)}
                  className="p-1.5 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors cursor-pointer border border-slate-100 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body Controls & Textarea */}
              <div className="py-4 space-y-4 overflow-y-auto flex-1 pr-1">
                {/* Template Selector Pills */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Modelo de Mensagem:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectSellerTemplate('padrao')}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        sellerReportTemplate === 'padrao'
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Resumo Padrão</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSellerTemplate('motivacional')}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        sellerReportTemplate === 'motivacional'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-indigo-50/50 text-indigo-700 border-indigo-100 hover:bg-indigo-100/60'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Foco & Meta</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectSellerTemplate('crediario')}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        sellerReportTemplate === 'crediario'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-emerald-50/50 text-emerald-700 border-emerald-100 hover:bg-emerald-100/60'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Mix Crediário</span>
                    </button>
                  </div>
                </div>

                {/* Custom Note Input */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Recado do Gerente para {selectedSellerForReport.vendedor.nome}:
                  </label>
                  <input
                    type="text"
                    value={customSellerNote}
                    onChange={(e) => handleSellerNoteChange(e.target.value)}
                    placeholder="Ex: Excelente ritmo no balcão hoje! Vamos focar na venda casada!"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Custom Yesterday Sale Input */}
                <div className="space-y-1.5 bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                      Vendas do Dia Anterior (Ontem):
                    </label>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Calculado automaticamente ou digite o valor realizado ontem por {selectedSellerForReport.vendedor.nome}:
                    </p>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={
                      customSellerYesterdaySale !== null
                        ? customSellerYesterdaySale
                        : (() => {
                            const sellerIds = vendedores.filter(v => v.nome.trim() === selectedSellerForReport.vendedor.nome.trim()).map(v => v.id);
                            return recebimentos
                              .filter(r => sellerIds.includes(r.vendedorId) && r.data === yesterdayDateStr)
                              .reduce((acc, r) => acc + (r.valor || 0), 0);
                          })()
                    }
                    onChange={(e) => handleSellerYesterdaySaleChangeInModal(Number(e.target.value) || 0)}
                    placeholder="0"
                    className="w-32 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-right text-emerald-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 shadow-2xs shrink-0"
                  />
                </div>

                {/* Editable Text Area */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                      Texto do Relatório (Editável):
                    </label>
                    <button
                      type="button"
                      onClick={() => setEditableSellerReportText(generateSellerReportText(selectedSellerForReport, sellerReportTemplate, customSellerNote))}
                      className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Restaurar Texto Gerado
                    </button>
                  </div>

                  <textarea
                    rows={9}
                    value={editableSellerReportText}
                    onChange={(e) => setEditableSellerReportText(e.target.value)}
                    className="w-full bg-slate-900 text-slate-100 font-mono text-xs rounded-2xl p-4 border border-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 leading-relaxed shadow-inner"
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedSellerForReport(null)}
                  className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer w-full sm:w-auto text-center"
                >
                  Cancelar
                </button>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleCopySellerReport}
                    className="flex-1 sm:flex-initial px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer border border-slate-200"
                  >
                    {copiedSellerReport ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span className="text-emerald-700">Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar Texto</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleSendSellerWhatsApp}
                    className="flex-1 sm:flex-initial px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer active:scale-95"
                  >
                    <Send className="w-4 h-4" />
                    <span>Enviar no WhatsApp</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Vendedor, Recebimento, Meta, MetaGeral } from '../types';
import { formatCurrency, formatMonthFull, getDefaultWorkingDays, getWorkingDaysRemaining } from '../utils';
import { 
  Target, 
  TrendingUp, 
  DollarSign, 
  Layers, 
  Edit3, 
  Save, 
  X, 
  Plus, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw,
  Info,
  Smartphone,
  Building2,
  Lock,
  ChevronRight,
  TrendingDown,
  Percent,
  Wallet,
  CreditCard,
  Coins,
  Calendar,
  Clock,
  User,
  Search,
  Trash2,
  Edit2,
  MessageSquare
} from 'lucide-react';

interface GerenteMaisProps {
  vendedores: Vendedor[];
  recebimentos: Recebimento[];
  metas: Meta[];
  metasGerais: MetaGeral[];
  onSetMetaGeral: (metaGeral: Omit<MetaGeral, 'id'>) => void;
  onAddRecebimento: (recebimento: Omit<Recebimento, 'id'>) => void;
  onEditRecebimento: (recebimento: Recebimento) => void;
  onDeleteRecebimento: (id: string) => void;
  mesSelecionado: string;
  setMesSelecionado: (mes: string) => void;
  isMonthClosed?: boolean;
}

export default function GerenteMais({
  vendedores,
  recebimentos,
  metas,
  metasGerais,
  onSetMetaGeral,
  onAddRecebimento,
  onEditRecebimento,
  onDeleteRecebimento,
  mesSelecionado,
  setMesSelecionado,
  isMonthClosed
}: GerenteMaisProps) {
  
  // States for Editing
  const [isEditing, setIsEditing] = useState(false);
  const [showLockConfirmModal, setShowLockConfirmModal] = useState(false);
  
  // Form values
  const [editVendasMeta, setEditVendasMeta] = useState('');
  const [editDuplicatasMeta, setEditDuplicatasMeta] = useState('');
  const [editRecebimentosMeta, setEditRecebimentosMeta] = useState('');

  // Overrides states
  const [useVendasOverride, setUseVendasOverride] = useState(false);
  const [editVendasOverride, setEditVendasOverride] = useState('');
  
  const [useDuplicatasOverride, setUseDuplicatasOverride] = useState(false);
  const [editDuplicatasOverride, setEditDuplicatasOverride] = useState('');

  const [useRecebimentosOverride, setUseRecebimentosOverride] = useState(false);
  const [editRecebimentosOverride, setEditRecebimentosOverride] = useState('');

  const [editEntradasCaixaRealizado, setEditEntradasCaixaRealizado] = useState('');
  const [editRecebimentosCartaoRealizado, setEditRecebimentosCartaoRealizado] = useState('');

  // Find or create default MetaGeral for selected month
  const currentMetaGeral = useMemo(() => {
    const found = metasGerais.find(mg => mg.mes === mesSelecionado);
    if (found) {
      if (!found.diasUteis) {
        return {
          ...found,
          diasUteis: getDefaultWorkingDays(mesSelecionado)
        };
      }
      return found;
    }

    // Default mock calculation if no configuration exists for this month
    const totalVendedorMetas = metas
      .filter(m => m.mes === mesSelecionado)
      .reduce((sum, m) => sum + m.valorMeta, 0);

    return {
      id: `mg_temp_${Date.now()}`,
      mes: mesSelecionado,
      vendasMeta: totalVendedorMetas > 0 ? totalVendedorMetas : 100000,
      duplicatasMeta: totalVendedorMetas > 0 ? totalVendedorMetas * 0.5 : 50000,
      recebimentosMeta: totalVendedorMetas > 0 ? totalVendedorMetas * 0.8 : 80000,
      diasUteis: getDefaultWorkingDays(mesSelecionado)
    };
  }, [metasGerais, mesSelecionado, metas]);

  // Extract all unique months from metas or metasGerais
  const mesesDisponiveis = useMemo(() => {
    const meses = new Set<string>();
    metas.forEach(m => meses.add(m.mes));
    metasGerais.forEach(mg => meses.add(mg.mes));
    // Sort descending
    return Array.from(meses).sort((a, b) => b.localeCompare(a));
  }, [metas, metasGerais]);

  // States for on-screen quick card inputs
  const [entradasCaixaInput, setEntradasCaixaInput] = useState('');
  const [recebimentosCartaoInput, setRecebimentosCartaoInput] = useState('');
  const [showQuickSaveSuccess, setShowQuickSaveSuccess] = useState(false);

  useEffect(() => {
    setEntradasCaixaInput(currentMetaGeral.entradasCaixaRealizado?.toString() || '');
    setRecebimentosCartaoInput(currentMetaGeral.recebimentosCartaoRealizado?.toString() || '');
  }, [currentMetaGeral, mesSelecionado]);

  // Realized values calculated from database
  const calculatedRealized = useMemo(() => {
    const activeSellerIds = new Set(vendedores.map(v => v.id));

    // 1. Vendas: sum of all salesperson real sales
    const totalVendas = metas
      .filter(m => m.mes === mesSelecionado && activeSellerIds.has(m.vendedorId))
      .reduce((sum, m) => sum + m.valorRealizado, 0);

    // 2. Duplicatas (installments / crediario): sum of all salesperson crediario sales
    const totalDuplicatas = metas
      .filter(m => m.mes === mesSelecionado && activeSellerIds.has(m.vendedorId))
      .reduce((sum, m) => sum + m.valorCrediario, 0);

    // 3. Recebimentos: sum of salespeople receipts + Caixa and Cartão manager inputs
    const baseRecebidos = recebimentos
      .filter(r => r.data.startsWith(mesSelecionado) && activeSellerIds.has(r.vendedorId))
      .reduce((sum, r) => sum + r.valor, 0);

    const entradasCaixa = currentMetaGeral.entradasCaixaRealizado || 0;
    const recebimentosCartao = currentMetaGeral.recebimentosCartaoRealizado || 0;
    const totalRecebidos = baseRecebidos + entradasCaixa + recebimentosCartao;

    return {
      vendas: totalVendas,
      duplicatas: totalDuplicatas,
      recebimentos: totalRecebidos
    };
  }, [metas, recebimentos, mesSelecionado, vendedores, currentMetaGeral]);

  // Final values after applying overrides if they exist
  const finalValues = useMemo(() => {
    const vendas = (currentMetaGeral.vendasRealizadoOverride !== undefined && currentMetaGeral.vendasRealizadoOverride !== null) 
      ? currentMetaGeral.vendasRealizadoOverride 
      : calculatedRealized.vendas;

    const duplicatas = (currentMetaGeral.duplicatasRealizadoOverride !== undefined && currentMetaGeral.duplicatasRealizadoOverride !== null) 
      ? currentMetaGeral.duplicatasRealizadoOverride 
      : calculatedRealized.duplicatas;

    const recebimentos = (currentMetaGeral.recebimentosRealizadoOverride !== undefined && currentMetaGeral.recebimentosRealizadoOverride !== null) 
      ? currentMetaGeral.recebimentosRealizadoOverride 
      : calculatedRealized.recebimentos;

    return {
      vendasRealizado: vendas,
      vendasMeta: currentMetaGeral.vendasMeta,
      vendasPct: currentMetaGeral.vendasMeta > 0 ? (vendas / currentMetaGeral.vendasMeta) * 100 : 0,

      duplicatasRealizado: duplicatas,
      duplicatasMeta: currentMetaGeral.duplicatasMeta,
      duplicatasPct: currentMetaGeral.duplicatasMeta > 0 ? (duplicatas / currentMetaGeral.duplicatasMeta) * 100 : 0,

      recebimentosRealizado: recebimentos,
      recebimentosMeta: currentMetaGeral.recebimentosMeta,
      recebimentosPct: currentMetaGeral.recebimentosMeta > 0 ? (recebimentos / currentMetaGeral.recebimentosMeta) * 100 : 0
    };
  }, [currentMetaGeral, calculatedRealized]);

  const diasUteisAtuais = useMemo(() => {
    return currentMetaGeral.diasUteis || getDefaultWorkingDays(mesSelecionado);
  }, [currentMetaGeral, mesSelecionado]);

  const diasRestantes = useMemo(() => {
    return getWorkingDaysRemaining(diasUteisAtuais, mesSelecionado);
  }, [diasUteisAtuais, mesSelecionado]);

  const metaFaturamentoFaltante = useMemo(() => {
    const valor = finalValues.vendasMeta - finalValues.vendasRealizado;
    return valor > 0 ? valor : 0;
  }, [finalValues]);

  const metaDiariaNecessaria = useMemo(() => {
    if (diasRestantes.length > 0) {
      return metaFaturamentoFaltante / diasRestantes.length;
    }
    return 0;
  }, [metaFaturamentoFaltante, diasRestantes]);

  const metaDiariaDuplicatasNecessaria = useMemo(() => {
    const falta = finalValues.duplicatasMeta - finalValues.duplicatasRealizado;
    if (falta > 0 && diasRestantes.length > 0) {
      return falta / diasRestantes.length;
    }
    return 0;
  }, [finalValues, diasRestantes]);

  const metaDiariaRecebimentosNecessaria = useMemo(() => {
    const falta = finalValues.recebimentosMeta - finalValues.recebimentosRealizado;
    if (falta > 0 && diasRestantes.length > 0) {
      return falta / diasRestantes.length;
    }
    return 0;
  }, [finalValues, diasRestantes]);

  const metaDiariaMedia = useMemo(() => {
    const totalDias = diasUteisAtuais.length || 1;
    return finalValues.vendasMeta / totalDias;
  }, [finalValues.vendasMeta, diasUteisAtuais]);

  const rankingVendedores = useMemo(() => {
    const map = new Map<string, {
      vendedor: Vendedor;
      vendasVal: number;
      metaVal: number;
    }>();

    vendedores.forEach(v => {
      const key = v.nome.trim();
      const vMetaObj = metas.find(m => m.vendedorId === v.id && m.mes === mesSelecionado);
      const vVendas = vMetaObj ? vMetaObj.valorRealizado : 0;
      const vMeta = vMetaObj ? vMetaObj.valorMeta : 0;

      if (!map.has(key)) {
        map.set(key, {
          vendedor: v,
          vendasVal: vVendas,
          metaVal: vMeta,
        });
      } else {
        const existing = map.get(key)!;
        existing.vendasVal += vVendas;
        existing.metaVal += vMeta;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.vendasVal - a.vendasVal);
  }, [vendedores, metas, mesSelecionado]);

  const getWhatsAppUrl = () => {
    const nomeMes = formatMonthFull(mesSelecionado).split(' de ')[0].toUpperCase();
    const totalDiasRestantes = diasRestantes.length;

    let text = `📊 *ACOMPANHAMENTO DE METAS - ${nomeMes}* 📊\n`;
    text += `⏳ *Faltam ${totalDiasRestantes} dias úteis para o fechamento do mês*\n\n`;

    // Sort sellers alphabetically
    const sortedSellers = [...rankingVendedores].sort((a, b) => a.vendedor.nome.localeCompare(b.vendedor.nome));

    sortedSellers.forEach(s => {
      const faltaVal = Math.max(0, s.metaVal - s.vendasVal);
      const metaDiaria = (faltaVal > 0 && totalDiasRestantes > 0) ? (faltaVal / totalDiasRestantes) : 0;

      text += `👤 *${s.vendedor.nome.toUpperCase()}*\n`;
      text += `✅ Vendido: ${formatCurrency(s.vendasVal)}\n`;
      text += `📉 Falta: ${formatCurrency(faltaVal)}\n`;
      text += `🔥 Meta Diária: ${formatCurrency(metaDiaria)}\n\n`;
    });

    // Store total (LOJA)
    const lojaFalta = Math.max(0, finalValues.vendasMeta - finalValues.vendasRealizado);
    const lojaMetaDiaria = totalDiasRestantes > 0 ? (lojaFalta / totalDiasRestantes) : 0;

    text += `🏢 *LOJA*\n`;
    text += `✅ Vendido: ${formatCurrency(finalValues.vendasRealizado)}\n`;
    text += `📉 Falta: ${formatCurrency(lojaFalta)}\n`;
    text += `🔥 Meta Diária: ${formatCurrency(lojaMetaDiaria)}\n`;

    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  };

  const handleConfirmToggleLock = () => {
    const nextIsEncerrado = !currentMetaGeral.isEncerrado;
    onSetMetaGeral({
      ...currentMetaGeral,
      isEncerrado: nextIsEncerrado
    });
    setShowLockConfirmModal(false);
  };

  const toggleWorkingDay = (dayNum: number) => {
    if (currentMetaGeral.isEncerrado) {
      alert('Este mês está encerrado. Reabra o mês para alterar os dias úteis.');
      return;
    }

    const [yearStr, monthStr] = mesSelecionado.split('-');
    const dayStr = String(dayNum).padStart(2, '0');
    const dateKey = `${yearStr}-${monthStr}-${dayStr}`;
    
    let newWorkingDays = [...diasUteisAtuais];
    if (newWorkingDays.includes(dateKey)) {
      newWorkingDays = newWorkingDays.filter(d => d !== dateKey);
    } else {
      newWorkingDays.push(dateKey);
    }
    
    onSetMetaGeral({
      ...currentMetaGeral,
      diasUteis: newWorkingDays
    });
  };

  // Enter edit mode & prefill values
  const handleStartEdit = () => {
    if (currentMetaGeral.isEncerrado) {
      alert('Este mês está encerrado. Reabra o mês para configurar as metas.');
      return;
    }

    setEditVendasMeta(currentMetaGeral.vendasMeta?.toString() || '0');
    setEditDuplicatasMeta(currentMetaGeral.duplicatasMeta?.toString() || '0');
    setEditRecebimentosMeta(currentMetaGeral.recebimentosMeta?.toString() || '0');

    if (currentMetaGeral.vendasRealizadoOverride !== undefined && currentMetaGeral.vendasRealizadoOverride !== null) {
      setUseVendasOverride(true);
      setEditVendasOverride(currentMetaGeral.vendasRealizadoOverride.toString());
    } else {
      setUseVendasOverride(false);
      setEditVendasOverride('');
    }

    if (currentMetaGeral.duplicatasRealizadoOverride !== undefined && currentMetaGeral.duplicatasRealizadoOverride !== null) {
      setUseDuplicatasOverride(true);
      setEditDuplicatasOverride(currentMetaGeral.duplicatasRealizadoOverride.toString());
    } else {
      setUseDuplicatasOverride(false);
      setEditDuplicatasOverride('');
    }

    if (currentMetaGeral.recebimentosRealizadoOverride !== undefined && currentMetaGeral.recebimentosRealizadoOverride !== null) {
      setUseRecebimentosOverride(true);
      setEditRecebimentosOverride(currentMetaGeral.recebimentosRealizadoOverride.toString());
    } else {
      setUseRecebimentosOverride(false);
      setEditRecebimentosOverride('');
    }

    setIsEditing(true);
  };

  // Save changes
  const handleSave = () => {
    if (currentMetaGeral.isEncerrado) {
      alert('Este mês está encerrado. Reabra o mês para salvar alterações.');
      return;
    }

    const vMeta = parseFloat(editVendasMeta) || 0;
    const dMeta = parseFloat(editDuplicatasMeta) || 0;
    const rMeta = parseFloat(editRecebimentosMeta) || 0;

    const vOverride = useVendasOverride ? (parseFloat(editVendasOverride) || 0) : undefined;
    const dOverride = useDuplicatasOverride ? (parseFloat(editDuplicatasOverride) || 0) : undefined;
    const rOverride = useRecebimentosOverride ? (parseFloat(editRecebimentosOverride) || 0) : undefined;

    onSetMetaGeral({
      ...currentMetaGeral,
      mes: mesSelecionado,
      vendasMeta: vMeta,
      vendasRealizadoOverride: vOverride,
      duplicatasMeta: dMeta,
      duplicatasRealizadoOverride: dOverride,
      recebimentosMeta: rMeta,
      recebimentosRealizadoOverride: rOverride
    });

    setIsEditing(false);
  };

  // Handler for saving quick manual entries of Caixa & Cartão
  const handleSaveCaixaCartao = () => {
    if (currentMetaGeral.isEncerrado) {
      alert('Este mês está encerrado. Reabra o mês para salvar entradas de caixa e cartão.');
      return;
    }

    const caixaVal = parseFloat(entradasCaixaInput) || 0;
    const cartaoVal = parseFloat(recebimentosCartaoInput) || 0;

    onSetMetaGeral({
      ...currentMetaGeral,
      entradasCaixaRealizado: caixaVal,
      recebimentosCartaoRealizado: cartaoVal
    });

    setShowQuickSaveSuccess(true);
    setTimeout(() => setShowQuickSaveSuccess(false), 3000);
  };

  // Recommendations and Diagnostics
  const businessAnalysis = useMemo(() => {
    const messages: { type: 'success' | 'warning' | 'info'; text: string; title: string }[] = [];
    const { vendasRealizado, vendasMeta, duplicatasRealizado, duplicatasMeta, recebimentosRealizado, recebimentosMeta, vendasPct, recebimentosPct, duplicatasPct } = finalValues;

    // Vendas Diagnostic
    if (vendasPct >= 100) {
      messages.push({
        type: 'success',
        title: 'Meta de Faturamento Batida!',
        text: 'Parabéns! A empresa superou a meta geral de vendas estabelecida para o mês.'
      });
    } else if (vendasPct >= 75) {
      messages.push({
        type: 'info',
        title: 'Faturamento no Caminho Certo',
        text: 'A meta de faturamento está próxima do objetivo. Mantenha o ritmo de vendas nesta reta final.'
      });
    } else {
      messages.push({
        type: 'warning',
        title: 'Alerta de Ritmo de Vendas',
        text: 'O faturamento acumulado está abaixo do esperado. Incentive a equipe com campanhas ou novos canais online.'
      });
    }

    // Recebimentos & Cash Flow Diagnostic
    if (vendasRealizado > 0) {
      const conversionRatio = (recebimentosRealizado / vendasRealizado) * 100;
      if (conversionRatio < 60) {
        messages.push({
          type: 'warning',
          title: 'Atenção ao Fluxo de Caixa!',
          text: `Os recebimentos representam apenas ${conversionRatio.toFixed(0)}% das vendas do mês. Alto volume a receber pode comprometer a liquidez imediata. Ative cobranças ou estimule pagamentos à vista/Pix.`
        });
      } else if (conversionRatio >= 90) {
        messages.push({
          type: 'success',
          title: 'Excelente Conversão em Caixa',
          text: `Praticamente todas as vendas foram liquidadas e convertidas em caixa disponível (${conversionRatio.toFixed(0)}%). Caixa saudável!`
        });
      }
    }

    // Duplicatas/Inadimplency Diagnostic
    if (vendasRealizado > 0) {
      const duplicataRatio = (duplicatasRealizado / vendasRealizado) * 100;
      if (duplicataRatio > 60) {
        messages.push({
          type: 'warning',
          title: 'Risco de Inadimplência Elevado',
          text: `A proporção de vendas no crediário (duplicatas) está muito alta (${duplicataRatio.toFixed(0)}%). Recomenda-se maior rigor na análise de crédito e incentivar vendas no Pix/Cartão de Débito.`
        });
      }
    }

    return messages;
  }, [finalValues]);

  // Overall Company Health Score
  const healthScore = useMemo(() => {
    const { vendasPct, duplicatasPct, recebimentosPct } = finalValues;
    const vScore = Math.min(vendasPct, 120);
    const dScore = Math.min(duplicatasPct, 120);
    const rScore = Math.min(recebimentosPct, 120);

    const score = ((vScore + dScore + rScore) / 3);
    return Math.round(score);
  }, [finalValues]);

  return (
    <div className="space-y-6">
      
      {/* Upper header section with month selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 text-white p-5 rounded-3xl shadow-lg border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3 fill-indigo-300/20" /> Painel de Diretoria
            </span>
            <span className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full">
              Gerente +
            </span>
          </div>
          <h2 className="text-xl font-black tracking-tight">Metas Gerais Corporativas</h2>
          <p className="text-slate-400 text-xs">
            Planejamento comercial estratégico de <span className="font-extrabold text-white">{formatMonthFull(mesSelecionado)}</span>
          </p>
        </div>
        
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full sm:w-auto z-10">
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700/50 p-1 px-3 rounded-2xl w-full sm:w-auto">
            <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap uppercase tracking-wider">Mês:</span>
            <select
              value={mesSelecionado}
              onChange={(e) => setMesSelecionado(e.target.value)}
              className="bg-transparent border-0 text-white text-sm font-black focus:ring-0 focus:outline-hidden cursor-pointer"
            >
              {mesesDisponiveis.map(m => (
                <option key={m} value={m} className="bg-slate-900 text-white font-bold">
                  {formatMonthFull(m)}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleStartEdit}
            className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs py-3 px-4 rounded-2xl shadow-md shadow-indigo-600/20 hover:shadow-indigo-500/30 transition-all active:scale-95 cursor-pointer w-full sm:w-auto"
          >
            <Edit3 className="w-3.5 h-3.5 stroke-[2.5px]" />
            <span>Configurar Metas</span>
          </button>
        </div>
      </div>

      {/* Month Closure Control & Lock Status Card */}
      <div className={`p-5 sm:p-6 rounded-3xl border transition-all shadow-sm ${
        currentMetaGeral.isEncerrado 
          ? 'bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-slate-900 border-amber-500/30 text-white' 
          : 'bg-white border-slate-200 text-slate-800'
      }`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3.5">
            <div className={`p-3 rounded-2xl shrink-0 ${
              currentMetaGeral.isEncerrado 
                ? 'bg-amber-500 text-slate-950 font-black shadow-md shadow-amber-500/20' 
                : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
            }`}>
              {currentMetaGeral.isEncerrado ? <Lock className="w-5 h-5 stroke-[2.5px]" /> : <CheckCircle2 className="w-5 h-5 stroke-[2.5px]" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black tracking-tight">
                  Status Comercial: <span className={currentMetaGeral.isEncerrado ? 'text-amber-400 font-black' : 'text-emerald-600 font-black'}>
                    {currentMetaGeral.isEncerrado ? '🔒 Mês Encerrado & Protegido' : '🟢 Mês Aberto para Lançamentos'}
                  </span>
                </h3>
              </div>
              <p className={`text-xs font-medium mt-0.5 ${currentMetaGeral.isEncerrado ? 'text-amber-200/80' : 'text-slate-500'}`}>
                {currentMetaGeral.isEncerrado 
                  ? `Os dados do mês de ${formatMonthFull(mesSelecionado)} estão oficialmente congelados. Lançamentos e edições estão bloqueados.`
                  : `Mês comercial de ${formatMonthFull(mesSelecionado)} ativo. Quando concluir todos os lançamentos do mês, clique ao lado para encerrar e travar alterações.`
                }
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowLockConfirmModal(true)}
            className={`px-5 py-3 rounded-2xl font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 shrink-0 w-full sm:w-auto shadow-md ${
              currentMetaGeral.isEncerrado
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/10'
            }`}
          >
            {currentMetaGeral.isEncerrado ? (
              <>
                <RefreshCw className="w-4 h-4 stroke-[2.5px]" />
                <span>Reabrir Mês para Edição</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 stroke-[2.5px]" />
                <span>Encerrar o Mês</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* The Three Core Goals Comparison */}
      {/* The Three Core Goals Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* CARD 1: GENERAL SALES */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl pointer-events-none" />
          
          <div className="space-y-4">
            <div className="flex justify-between items-start gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-5 h-5 stroke-[2.5px]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-800 tracking-tight">1. Vendas Gerais</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Faturamento Total</p>
                </div>
              </div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                finalValues.vendasPct >= 100 
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                  : 'bg-blue-50 text-blue-600 border border-blue-100'
              }`}>
                {finalValues.vendasPct.toFixed(0)}%
              </span>
            </div>

            {/* Target vs Actual Display */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Meta Estipulada</span>
                <span className="text-base sm:text-lg font-black text-slate-800 tracking-tight mt-0.5 block font-mono truncate">
                  {formatCurrency(finalValues.vendasMeta)}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Realizado</span>
                <span className="text-base sm:text-lg font-black text-slate-800 tracking-tight mt-0.5 block font-mono truncate">
                  {formatCurrency(finalValues.vendasRealizado)}
                </span>
              </div>
            </div>

            {/* Custom integration bar */}
            <div className="space-y-1.5 pt-1">
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(finalValues.vendasPct, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-slate-400 font-extrabold">
                <span>0%</span>
                <span>Faltam {formatCurrency(metaFaturamentoFaltante)}</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-500 flex items-center gap-1.5 min-w-0">
            {(currentMetaGeral.vendasRealizadoOverride !== undefined && currentMetaGeral.vendasRealizadoOverride !== null) ? (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-bold text-amber-600 truncate">Lançado manualmente</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <span className="truncate">Soma equipe: {formatCurrency(calculatedRealized.vendas)}</span>
              </>
            )}
          </div>
        </div>

        {/* CARD 2: DOUBLE SALES / DUPLICATAS */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
          
          <div className="space-y-4">
            <div className="flex justify-between items-start gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5 stroke-[2.5px]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-800 tracking-tight">2. Crediário (Duplicatas)</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vendas Parceladas</p>
                </div>
              </div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                finalValues.duplicatasPct >= 100 
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                  : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
              }`}>
                {finalValues.duplicatasPct.toFixed(0)}%
              </span>
            </div>

            {/* Target vs Actual Display */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Meta Crediário</span>
                <span className="text-base sm:text-lg font-black text-slate-800 tracking-tight mt-0.5 block font-mono truncate">
                  {formatCurrency(finalValues.duplicatasMeta)}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Realizado</span>
                <span className="text-base sm:text-lg font-black text-slate-800 tracking-tight mt-0.5 block font-mono truncate">
                  {formatCurrency(finalValues.duplicatasRealizado)}
                </span>
              </div>
            </div>

            {/* Custom integration bar */}
            <div className="space-y-1.5 pt-1">
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(finalValues.duplicatasPct, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-slate-400 font-extrabold">
                <span>0%</span>
                <span>Crediário Acumulado</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-500 flex items-center gap-1.5 min-w-0">
            {(currentMetaGeral.duplicatasRealizadoOverride !== undefined && currentMetaGeral.duplicatasRealizadoOverride !== null) ? (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-bold text-amber-600 truncate">Lançado manualmente</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className="truncate">Soma crediário equipe: {formatCurrency(calculatedRealized.duplicatas)}</span>
              </>
            )}
          </div>
        </div>

        {/* CARD 3: RECEIPTS */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
          
          <div className="space-y-4">
            <div className="flex justify-between items-start gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <DollarSign className="w-5 h-5 stroke-[2.5px]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-800 tracking-tight">3. Recebimentos</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Liquidez de Caixa</p>
                </div>
              </div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                finalValues.recebimentosPct >= 100 
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                  : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
              }`}>
                {finalValues.recebimentosPct.toFixed(0)}%
              </span>
            </div>

            {/* Target vs Actual Display */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Meta Recebimento</span>
                <span className="text-base sm:text-lg font-black text-slate-800 tracking-tight mt-0.5 block font-mono truncate">
                  {formatCurrency(finalValues.recebimentosMeta)}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Recebido</span>
                <span className="text-base sm:text-lg font-black text-slate-800 tracking-tight mt-0.5 block font-mono truncate">
                  {formatCurrency(finalValues.recebimentosRealizado)}
                </span>
              </div>
            </div>

            {/* Custom integration bar */}
            <div className="space-y-1.5 pt-1">
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(finalValues.recebimentosPct, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-slate-400 font-extrabold pb-1">
                <span>0%</span>
                <span>Caixa Líquido</span>
                <span>100%</span>
              </div>
            </div>

            {/* Salary Simulation (0.34% commission on receipts) */}
            <div className="bg-emerald-50/60 border border-emerald-100 p-2.5 rounded-2xl space-y-1 shadow-2xs">
              <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-wider text-slate-500">
                <span>Comissão Gerencial</span>
                <span className="text-[8.5px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-md font-black">
                  0.34%
                </span>
              </div>
              <div className="flex justify-between items-baseline gap-2 pt-0.5">
                <span className="text-[9.5px] text-slate-500 font-extrabold uppercase">Comissão:</span>
                <span className="text-sm font-black text-emerald-600 font-mono">
                  {formatCurrency(finalValues.recebimentosRealizado * 0.0034)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-500 flex items-center gap-1.5 min-w-0">
            {(currentMetaGeral.recebimentosRealizadoOverride !== undefined && currentMetaGeral.recebimentosRealizadoOverride !== null) ? (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-bold text-amber-600 truncate">Lançado manualmente</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="truncate">Soma recebidos: {formatCurrency(calculatedRealized.recebimentos)}</span>
              </>
            )}
          </div>
        </div>

      </div>

      {/* SEÇÃO: PLANEJAMENTO DE DIAS ÚTEIS E CALENDÁRIO */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs space-y-6 mt-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-md bg-indigo-50 text-indigo-600">
                <Calendar className="w-4 h-4 shrink-0" />
              </span>
              <h3 className="font-black text-slate-800 text-base">Planejamento de Dias Úteis para a Meta</h3>
            </div>
            <p className="text-xs text-slate-400">
              Marque ou desmarque os dias úteis no calendário abaixo para calcular a meta diária restante de <span className="font-extrabold text-slate-700">{formatMonthFull(mesSelecionado)}</span>
            </p>
          </div>
          
          {/* Métricas rápidas */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-slate-50 border border-slate-100 p-2.5 px-4 rounded-2xl flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-slate-500" />
              <div>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Dias Úteis Totais</span>
                <span className="text-xs font-black text-slate-700">{diasUteisAtuais.length} dias</span>
              </div>
            </div>
            <div className="bg-indigo-50/70 border border-indigo-100 p-2.5 px-4 rounded-2xl flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-indigo-600" />
              <div>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Dias Restantes</span>
                <span className="text-xs font-black text-indigo-700">{diasRestantes.length} dias</span>
              </div>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 p-2.5 px-4 rounded-2xl flex items-center gap-2.5">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <div>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Meta Diária Ideal</span>
                <span className="text-xs font-black text-emerald-700">{formatCurrency(metaDiariaMedia)}/dia</span>
              </div>
            </div>
            {metaDiariaNecessaria > 0 ? (
              <div className="bg-blue-50 border border-blue-100 p-2.5 px-4 rounded-2xl flex items-center gap-2.5">
                <Target className="w-4 h-4 text-blue-600 animate-pulse" />
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Meta Diária Restante</span>
                  <span className="text-xs font-black text-blue-700">{formatCurrency(metaDiariaNecessaria)}/dia</span>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 px-4 rounded-2xl flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <div>
                  <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-wider block">Status Meta</span>
                  <span className="text-xs font-black text-emerald-600">Meta Batida! 🎉</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Calendar Layout Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Mini Calendário (Grid de 7 colunas) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Clique nos dias para alternar:</span>
              
              {/* Presets */}
              <div className="flex items-center gap-2 flex-wrap text-slate-600 font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    const presetDays = getDefaultWorkingDays(mesSelecionado);
                    onSetMetaGeral({
                      ...currentMetaGeral,
                      diasUteis: presetDays
                    });
                  }}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100/80 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Segunda a Sábado
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const [y, m] = mesSelecionado.split('-');
                    const year = parseInt(y);
                    const month = parseInt(m) - 1;
                    const days: string[] = [];
                    const date = new Date(year, month, 1);
                    while (date.getMonth() === month) {
                      const dayOfWeek = date.getDay();
                      if (dayOfWeek !== 0 && dayOfWeek !== 6) { // No Sundays, no Saturdays
                        const dayStr = String(date.getDate()).padStart(2, '0');
                        days.push(`${y}-${m}-${dayStr}`);
                      }
                      date.setDate(date.getDate() + 1);
                    }
                    onSetMetaGeral({
                      ...currentMetaGeral,
                      diasUteis: days
                    });
                  }}
                  className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100/80 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Segunda a Sexta
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetMetaGeral({
                      ...currentMetaGeral,
                      diasUteis: []
                    });
                  }}
                  className="text-[10px] font-bold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100/80 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Limpar Tudo
                </button>
              </div>
            </div>

            {/* Calendário Real */}
            <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100">
              {/* Cabeçalho do dia da semana */}
              <div className="grid grid-cols-7 gap-1 text-center font-bold text-[10px] text-slate-400 uppercase tracking-wider mb-2">
                <span>Dom</span>
                <span>Seg</span>
                <span>Ter</span>
                <span>Qua</span>
                <span>Qui</span>
                <span>Sex</span>
                <span>Sáb</span>
              </div>

              {/* Grid de Dias */}
              <div className="grid grid-cols-7 gap-1.5">
                {/* Blank spaces for preceding days */}
                {(() => {
                  const [y, m] = mesSelecionado.split('-');
                  const firstDayIndex = new Date(parseInt(y), parseInt(m) - 1, 1).getDay();
                  return Array.from({ length: firstDayIndex }).map((_, idx) => (
                    <div key={`blank-${idx}`} className="aspect-square bg-transparent" />
                  ));
                })()}

                {/* Days of the month */}
                {(() => {
                  const [y, m] = mesSelecionado.split('-');
                  const daysInMonth = new Date(parseInt(y), parseInt(m), 0).getDate();
                  const todayStr = new Date().toLocaleDateString('en-CA');
                  
                  return Array.from({ length: daysInMonth }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const dayStr = String(dayNum).padStart(2, '0');
                    const dateKey = `${y}-${m}-${dayStr}`;
                    const isWorking = diasUteisAtuais.includes(dateKey);
                    const isToday = todayStr === dateKey;
                    const isPast = dateKey < todayStr;

                    return (
                      <button
                        key={dayNum}
                        type="button"
                        onClick={() => toggleWorkingDay(dayNum)}
                        className={`aspect-square rounded-xl text-xs font-bold transition-all duration-150 flex flex-col items-center justify-center relative cursor-pointer active:scale-90 border ${
                          isWorking 
                            ? isToday
                              ? 'bg-indigo-600 border-indigo-700 text-white shadow-md shadow-indigo-600/10'
                              : isPast 
                                ? 'bg-indigo-50 border-indigo-100 text-indigo-700/60'
                                : 'bg-indigo-500 border-indigo-600 text-white shadow-xs hover:bg-indigo-600 hover:border-indigo-700'
                            : isToday
                              ? 'bg-slate-100 border-slate-300 text-slate-800 font-black'
                              : 'bg-white border-slate-150 text-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        <span>{dayNum}</span>
                        {isToday && (
                          <span className="absolute bottom-1 w-1 h-1 bg-amber-400 rounded-full" />
                        )}
                      </button>
                    );
                  });
                })()}
              </div>
            </div>
          </div>

          {/* Lateral explicativa e resumo detalhado da meta diária */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 flex flex-col justify-between">
            <div className="space-y-4">
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Target className="w-4 h-4 text-indigo-600" />
                Resumo de Ritmo Comercial
              </h4>

              <div className="space-y-3.5">
                <div className="p-3 bg-white rounded-xl border border-slate-100 space-y-1">
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">Meta Estabelecida</span>
                  <span className="text-base font-black text-slate-800 block">{formatCurrency(finalValues.vendasMeta)}</span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-100 space-y-1">
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">Realizado Acumulado</span>
                  <span className="text-base font-black text-slate-800 block">{formatCurrency(finalValues.vendasRealizado)}</span>
                  <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 pt-1 border-t border-slate-50 font-semibold">
                    <span>Faltam {formatCurrency(metaFaturamentoFaltante)}</span>
                    <span className="text-indigo-600">{finalValues.vendasPct.toFixed(0)}% batido</span>
                  </div>
                </div>

                <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100/50 space-y-1">
                  <span className="text-[9px] font-bold text-indigo-500 uppercase block">Projeção Diária Necessária</span>
                  {metaDiariaNecessaria > 0 ? (
                    <>
                      <span className="text-base font-black text-indigo-700 block">
                        {formatCurrency(metaDiariaNecessaria)} <span className="text-xs font-bold text-indigo-500">/ dia útil</span>
                      </span>
                      <p className="text-[10px] text-slate-500 leading-normal font-semibold">
                        Para atingir a meta nos <strong>{diasRestantes.length} dias úteis</strong> restantes, o faturamento comercial diário precisa manter este ritmo.
                      </p>
                    </>
                  ) : (
                    <>
                      <span className="text-base font-black text-emerald-600 block flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Meta Batida!
                      </span>
                      <p className="text-[10px] text-slate-500 leading-normal font-semibold">
                        O faturamento realizado já superou a meta geral! Todo faturamento adicional agora é crescimento líquido para o time.
                      </p>
                    </>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <a
                    href={getWhatsAppUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs py-3 px-4 rounded-xl shadow-xs hover:shadow-md active:scale-95 transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer border border-transparent"
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    Enviar p/ WhatsApp dos Vendedores
                  </a>
                </div>
              </div>
            </div>

            <div className="text-[10px] text-slate-400 leading-relaxed pt-3 border-t border-slate-200/50 mt-4 font-semibold">
              ℹ️ O cálculo leva em conta apenas os dias marcados como úteis. Dias de folga desmarcados são desconsiderados do ritmo necessário.
            </div>
          </div>

        </div>
      </div>

      {/* SEÇÃO: CONTROLE DE ENTRADAS (CAIXA E CARTÃO) - GERENTE+ */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xs space-y-6 mt-6">
        
        {/* Card Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-md bg-indigo-50 text-indigo-600">
                <Wallet className="w-4 h-4 shrink-0" />
              </span>
              <h3 className="font-black text-slate-800 text-base">Controle de Entradas (Caixa e Cartões)</h3>
            </div>
            <p className="text-xs text-slate-400">
              Gerencie os totais de faturamento em dinheiro no caixa e recebimentos de cartão para <span className="font-extrabold text-slate-700">{formatMonthFull(mesSelecionado)}</span>
            </p>
          </div>
          
          {/* Quick counters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-emerald-50/50 border border-emerald-100 p-2.5 px-4 rounded-2xl flex items-center gap-2.5">
              <Coins className="w-4 h-4 text-emerald-600" />
              <div>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Entrada Caixa</span>
                <span className="text-xs font-black text-slate-700">{formatCurrency(currentMetaGeral.entradasCaixaRealizado || 0)}</span>
              </div>
            </div>
            <div className="bg-blue-50/50 border border-blue-100 p-2.5 px-4 rounded-2xl flex items-center gap-2.5">
              <CreditCard className="w-4 h-4 text-blue-600" />
              <div>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Recebido Cartão</span>
                <span className="text-xs font-black text-slate-700">{formatCurrency(currentMetaGeral.recebimentosCartaoRealizado || 0)}</span>
              </div>
            </div>
            <div className="bg-indigo-50/50 border border-indigo-100 p-2.5 px-4 rounded-2xl flex items-center gap-2.5">
              <DollarSign className="w-4 h-4 text-indigo-600" />
              <div>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Total Geral</span>
                <span className="text-xs font-black text-indigo-700">
                  {formatCurrency((currentMetaGeral.entradasCaixaRealizado || 0) + (currentMetaGeral.recebimentosCartaoRealizado || 0))}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Form + Graph Content Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Form Side */}
          <div className="space-y-4 bg-slate-50/60 p-5 rounded-2xl border border-slate-100">
            <h4 className="text-xs font-black text-slate-600 uppercase tracking-wider">Definir Valores Realizados do Mês</h4>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Entradas no Caixa (R$)</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">R$</span>
                    <input
                      type="number"
                      value={entradasCaixaInput}
                      onChange={(e) => setEntradasCaixaInput(e.target.value)}
                      placeholder="Ex: 25000"
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-extrabold text-slate-700"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Recebimentos de Cartão (R$)</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">R$</span>
                    <input
                      type="number"
                      value={recebimentosCartaoInput}
                      onChange={(e) => setRecebimentosCartaoInput(e.target.value)}
                      placeholder="Ex: 38000"
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-extrabold text-slate-700"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveCaixaCartao}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-xl shadow-md hover:shadow-lg hover:shadow-indigo-500/15 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Salvar Valores de Caixa e Cartão</span>
                </button>

                {showQuickSaveSuccess && (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-emerald-600 text-xs font-extrabold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Salvo com sucesso!</span>
                  </motion.div>
                )}
              </div>
            </div>
            
            <div className="p-3.5 bg-slate-100/80 rounded-xl text-[10px] leading-relaxed text-slate-500 font-medium">
              💡 <strong>Dica do Gerente</strong>: Insira os totais gerais calculados no fechamento mensal do seu caixa e o extrato da maquininha de cartão. Estes valores alimentam automaticamente os gráficos de fluxo nas outras telas.
            </div>
          </div>

          {/* Graph Side */}
          <div className="flex flex-col justify-between bg-slate-50/30 p-5 rounded-2xl border border-slate-100">
            <div>
              <h4 className="text-xs font-black text-slate-600 uppercase tracking-wider mb-4">Proporção Realizada (Dinheiro vs Cartão)</h4>
              
              {(() => {
                const caixaVal = parseFloat(entradasCaixaInput) || 0;
                const cartaoVal = parseFloat(recebimentosCartaoInput) || 0;
                const totalVal = caixaVal + cartaoVal;
                
                const caixaPct = totalVal > 0 ? (caixaVal / totalVal) * 100 : 0;
                const cartaoPct = totalVal > 0 ? (cartaoVal / totalVal) * 100 : 0;

                if (totalVal === 0) {
                  return (
                    <div className="py-12 text-center text-slate-400 text-xs font-semibold flex flex-col items-center justify-center">
                      <Wallet className="w-8 h-8 stroke-1 text-slate-300 mb-2" />
                      <p>Insira os valores ao lado para visualizar a distribuição gráfica.</p>
                    </div>
                  );
                }

                return (
                  <div className="space-y-5">
                    <div className="flex justify-between items-end text-xs font-black text-slate-700">
                      <span className="flex items-center gap-1.5 text-emerald-600">
                        <Coins className="w-3.5 h-3.5" /> Caixa ({caixaPct.toFixed(1)}%)
                      </span>
                      <span className="flex items-center gap-1.5 text-blue-600">
                        <CreditCard className="w-3.5 h-3.5" /> Cartão ({cartaoPct.toFixed(1)}%)
                      </span>
                    </div>

                    {/* Progress Bar ratio */}
                    <div className="w-full h-4 bg-slate-100 rounded-full flex overflow-hidden shadow-inner">
                      <div 
                        className="h-full bg-emerald-500 transition-all duration-500" 
                        style={{ width: `${caixaPct}%` }} 
                        title={`Caixa: ${formatCurrency(caixaVal)}`} 
                      />
                      <div 
                        className="h-full bg-blue-500 transition-all duration-500" 
                        style={{ width: `${cartaoPct}%` }} 
                        title={`Cartão: ${formatCurrency(cartaoVal)}`} 
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-1">
                      <div className="bg-white p-3.5 rounded-xl border border-slate-100">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Total Caixa</span>
                        <span className="text-base font-black text-emerald-600 tracking-tight mt-0.5 block">
                          {formatCurrency(caixaVal)}
                        </span>
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-slate-100">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Total Cartão</span>
                        <span className="text-base font-black text-blue-600 tracking-tight mt-0.5 block">
                          {formatCurrency(cartaoVal)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="text-[10px] text-slate-400 font-medium pt-3 mt-4 border-t border-slate-100">
              📊 Esta representação ajuda a entender a liquidez imediata da sua empresa comparando recebimentos digitais com entradas em dinheiro físico.
            </div>
          </div>

        </div>

      </div>

      {/* EDITING GOALS POPUP MODAL */}
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col justify-between"
            >
              
              {/* Header */}
              <div className="p-5 border-b border-slate-100 bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <h3 className="font-black text-sm uppercase tracking-wider text-indigo-300">Ajuste de Metas Gerais</h3>
                  <p className="text-xs text-slate-300">{formatMonthFull(mesSelecionado)}</p>
                </div>
                <button 
                  onClick={() => setIsEditing(false)}
                  className="p-1.5 hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5 text-slate-300" />
                </button>
              </div>

              {/* Form Content */}
              <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
                
                {/* 1. VENDAS GOAL */}
                <div className="space-y-2.5 p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
                  <div className="flex items-center gap-2 text-blue-700">
                    <TrendingUp className="w-4 h-4 stroke-[2.5px]" />
                    <label className="text-xs font-black uppercase tracking-wider">1. Meta Geral de Vendas (R$)</label>
                  </div>
                  <input
                    type="number"
                    value={editVendasMeta}
                    onChange={(e) => setEditVendasMeta(e.target.value)}
                    placeholder="Ex: 100000"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                  
                  {/* Override control */}
                  <div className="pt-2 border-t border-blue-100/40 space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useVendasOverride}
                        onChange={(e) => setUseVendasOverride(e.target.checked)}
                        className="rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-[11px] font-semibold text-slate-600">Sobrescrever Faturamento Realizado (Manual)</span>
                    </label>
                    {useVendasOverride && (
                      <input
                        type="number"
                        value={editVendasOverride}
                        onChange={(e) => setEditVendasOverride(e.target.value)}
                        placeholder={`Automático: ${calculatedRealized.vendas}`}
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                    )}
                  </div>
                </div>

                {/* 2. DUPLICATAS GOAL */}
                <div className="space-y-2.5 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100">
                  <div className="flex items-center gap-2 text-indigo-700">
                    <Layers className="w-4 h-4 stroke-[2.5px]" />
                    <label className="text-xs font-black uppercase tracking-wider">2. Meta de Vendas em Duplicata (R$)</label>
                  </div>
                  <input
                    type="number"
                    value={editDuplicatasMeta}
                    onChange={(e) => setEditDuplicatasMeta(e.target.value)}
                    placeholder="Ex: 50000"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />

                  {/* Override control */}
                  <div className="pt-2 border-t border-indigo-100/40 space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useDuplicatasOverride}
                        onChange={(e) => setUseDuplicatasOverride(e.target.checked)}
                        className="rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="text-[11px] font-semibold text-slate-600">Sobrescrever Realizado Duplicatas (Manual)</span>
                    </label>
                    {useDuplicatasOverride && (
                      <input
                        type="number"
                        value={editDuplicatasOverride}
                        onChange={(e) => setEditDuplicatasOverride(e.target.value)}
                        placeholder={`Automático: ${calculatedRealized.duplicatas}`}
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                    )}
                  </div>
                </div>

                {/* 3. RECEBIMENTOS GOAL */}
                <div className="space-y-2.5 p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                  <div className="flex items-center gap-2 text-emerald-700">
                    <DollarSign className="w-4 h-4 stroke-[2.5px]" />
                    <label className="text-xs font-black uppercase tracking-wider">3. Meta Geral de Recebimentos (R$)</label>
                  </div>
                  <input
                    type="number"
                    value={editRecebimentosMeta}
                    onChange={(e) => setEditRecebimentosMeta(e.target.value)}
                    placeholder="Ex: 80000"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />

                  {/* Override control */}
                  <div className="pt-2 border-t border-emerald-100/40 space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useRecebimentosOverride}
                        onChange={(e) => setUseRecebimentosOverride(e.target.checked)}
                        className="rounded-sm border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-[11px] font-semibold text-slate-600">Sobrescrever Realizado de Recebidos (Manual)</span>
                    </label>
                    {useRecebimentosOverride && (
                      <input
                        type="number"
                        value={editRecebimentosOverride}
                        onChange={(e) => setEditRecebimentosOverride(e.target.value)}
                        placeholder={`Automático: ${calculatedRealized.recebimentos}`}
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      />
                    )}
                  </div>
                </div>

              </div>

              {/* Actions */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3.5">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2.5 text-xs font-black text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Confirmar Metas</span>
                </button>
              </div>

            </motion.div>
          </div>
        )}

        {/* Modal de Confirmação de Encerramento / Reabertura do Mês */}
        {showLockConfirmModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden"
            >
              <div className="p-6 space-y-5">
                <div className="flex justify-between items-start">
                  <div className={`p-3 rounded-2xl ${
                    currentMetaGeral.isEncerrado 
                      ? 'bg-blue-50 text-blue-600' 
                      : 'bg-amber-50 text-amber-600'
                  }`}>
                    {currentMetaGeral.isEncerrado ? <RefreshCw className="w-6 h-6 stroke-[2.5px]" /> : <Lock className="w-6 h-6 stroke-[2.5px]" />}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLockConfirmModal(false)}
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">
                    {currentMetaGeral.isEncerrado
                      ? `Reabrir Mês de ${formatMonthFull(mesSelecionado)}?`
                      : `Encerrar Mês de ${formatMonthFull(mesSelecionado)}?`
                    }
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    {currentMetaGeral.isEncerrado
                      ? `Ao reabrir o mês, você e sua equipe poderão realizar edições, incluir novos faturamentos e alterar as metas deste período.`
                      : `Ao encerrar o mês comercial, todos os lançamentos de faturamento, vendas e metas do mês de ${formatMonthFull(mesSelecionado)} serão congelados, prevenindo alterações acidentais.`
                    }
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowLockConfirmModal(false)}
                    className="px-4 py-2.5 rounded-xl font-bold text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmToggleLock}
                    className={`px-5 py-2.5 rounded-xl font-black text-xs text-white shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-2 ${
                      currentMetaGeral.isEncerrado
                        ? 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20'
                        : 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/20'
                    }`}
                  >
                    {currentMetaGeral.isEncerrado ? (
                      <>
                        <RefreshCw className="w-4 h-4" />
                        <span>Sim, Reabrir Mês</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Sim, Encerrar Mês</span>
                      </>
                    )}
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

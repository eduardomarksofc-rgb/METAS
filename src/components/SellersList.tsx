import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Vendedor, Meta, Recebimento } from '../types';
import { 
  formatCurrency, 
  formatMonthFull, 
  parseBrazilianCurrency,
  calculateTicketMedioBonus,
  calculateCrediarioBonus
} from '../utils';
import { 
  Users, 
  Plus, 
  Trash2, 
  Edit2, 
  Target, 
  Mail, 
  Briefcase, 
  X, 
  Calendar,
  Save,
  Palette,
  Sparkles,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Building2,
  Smartphone,
  Layers,
  AlertTriangle,
  HelpCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Award,
  Flame,
  Zap,
  MessageSquare,
  Lock,
  UserCheck,
  CreditCard,
  Trophy,
  Gift,
  Percent
} from 'lucide-react';

interface SellersListProps {
  vendedores: Vendedor[];
  metas: Meta[];
  recebimentos?: Recebimento[];
  onAddVendedor: (vendedor: Omit<Vendedor, 'id'>) => void;
  onEditVendedor: (vendedor: Vendedor) => void;
  onDeleteVendedor: (id: string | string[]) => void;
  onSetMeta: (
    vendedorId: string, 
    mes: string, 
    valorMeta: number, 
    valorRealizado: number, 
    valorAVista: number, 
    valorCrediario: number,
    clientesAtendidos?: number,
    metaTicketMedio?: number,
    novosCrediarios?: number
  ) => void;
  onSaveBatchDailySales?: (dataStr: string, salesMap: Record<string, number>) => Promise<void>;
  onAddRecebimento?: (recebimento: Omit<Recebimento, 'id'>) => void;
  mesSelecionado: string;
  isMonthClosed?: boolean;
}

const PRESET_COLORS = [
  '#3b82f6', // Royal Blue
  '#10b981', // Emerald Green
  '#f59e0b', // Amber/Orange
  '#ec4899', // Hot Pink
  '#8b5cf6', // Violet Purple
  '#ef4444', // Coral Red
  '#06b6d4', // Bright Cyan
  '#14b8a6', // Cool Teal
];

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
    <div className="relative flex p-1 bg-slate-100/90 rounded-xl border border-slate-200/40 w-full select-none">
      {options.map((option) => {
        const isSelected = selected === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className="relative flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold transition-all rounded-lg focus:outline-hidden cursor-pointer z-10 text-slate-600 hover:text-slate-900"
          >
            {isSelected && (
              <motion.div
                layoutId="segmented-active-pill"
                className="absolute inset-0 bg-white rounded-lg shadow-sm border border-slate-200/20"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-20 flex items-center gap-1.5">
              {getIcon && getIcon(option)}
              <span className={isSelected ? 'text-slate-800 font-extrabold' : ''}>{getLabel(option)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function SellersList({
  vendedores,
  metas,
  recebimentos = [],
  onAddVendedor,
  onEditVendedor,
  onDeleteVendedor,
  onSetMeta,
  onSaveBatchDailySales,
  onAddRecebimento,
  mesSelecionado,
  isMonthClosed
}: SellersListProps) {
  
  // State for tracking inline delete confirmation
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Track expanded state for each seller card
  const [expandedSellers, setExpandedSellers] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedSellers(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Modals / Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVendedor, setEditingVendedor] = useState<Vendedor | null>(null);
  const [showMetaForm, setShowMetaForm] = useState<{
    vendedorId: string;
    mes: string;
  } | null>(null);
  const [showQuickAdd, setShowQuickAdd] = useState<{
    vendedorId: string;
    nomeVendedor: string;
    cor: string;
  } | null>(null);

  // Batch Daily Sales Feeding Modal state
  const [showBatchDailyModal, setShowBatchDailyModal] = useState(false);
  const [batchDailyDate, setBatchDailyDate] = useState<string>(() => {
    const today = new Date().toISOString().split('T')[0];
    if (today.startsWith(mesSelecionado)) return today;
    return `${mesSelecionado}-01`;
  });
  const [batchAVistaMap, setBatchAVistaMap] = useState<Record<string, string>>({});
  const [batchCrediarioMap, setBatchCrediarioMap] = useState<Record<string, string>>({});
  const [batchOnlineAVistaMap, setBatchOnlineAVistaMap] = useState<Record<string, string>>({});
  const [batchOnlineCrediarioMap, setBatchOnlineCrediarioMap] = useState<Record<string, string>>({});
  const [batchClientesMap, setBatchClientesMap] = useState<Record<string, string>>({});
  const [batchCrediariosMap, setBatchCrediariosMap] = useState<Record<string, string>>({});
  const [isSavingBatch, setIsSavingBatch] = useState(false);
  const [showBatchSuccess, setShowBatchSuccess] = useState(false);

  // Sync batch sales map when date changes or modal opens
  React.useEffect(() => {
    if (showBatchDailyModal) {
      const aVistaMap: Record<string, string> = {};
      const crediarioMap: Record<string, string> = {};
      const onlineAVistaMap: Record<string, string> = {};
      const onlineCrediarioMap: Record<string, string> = {};
      const clientesMap: Record<string, string> = {};
      const crediariosMap: Record<string, string> = {};

      vendedores.forEach(v => {
        const rec = recebimentos.find(r => r.vendedorId === v.id && r.data === batchDailyDate);
        if (rec) {
          if (v.canal === 'Online') {
            onlineAVistaMap[v.id] = rec.valor > 0 ? rec.valor.toString() : '';
          } else {
            aVistaMap[v.id] = rec.valor > 0 ? rec.valor.toString() : '';
          }
        }

        const metaObj = metas.find(m => m.vendedorId === v.id && m.mes === mesSelecionado);
        clientesMap[v.id] = metaObj && metaObj.clientesAtendidos ? metaObj.clientesAtendidos.toString() : '';
        crediariosMap[v.id] = metaObj && metaObj.novosCrediarios ? metaObj.novosCrediarios.toString() : '';
      });

      setBatchAVistaMap(aVistaMap);
      setBatchCrediarioMap(crediarioMap);
      setBatchOnlineAVistaMap(onlineAVistaMap);
      setBatchOnlineCrediarioMap(onlineCrediarioMap);
      setBatchClientesMap(clientesMap);
      setBatchCrediariosMap(crediariosMap);
    }
  }, [showBatchDailyModal, batchDailyDate, vendedores, recebimentos, metas, mesSelecionado]);

  const handleOpenBatchModal = () => {
    if (isMonthClosed) {
      alert('🔒 Mês Encerrado: Este mês foi encerrado pelo gerente. Para alimentar vendas, reabra o mês no Gerente +.');
      return;
    }
    setShowBatchDailyModal(true);
  };

  const handleSaveBatchFromList = async () => {
    if (!onSaveBatchDailySales) return;
    setIsSavingBatch(true);
    try {
      const parsedMap: Record<string, number> = {};

      vendedores.forEach(v => {
        const avF = parseBrazilianCurrency(batchAVistaMap[v.id] || '0');
        const crF = parseBrazilianCurrency(batchCrediarioMap[v.id] || '0');
        const avO = parseBrazilianCurrency(batchOnlineAVistaMap[v.id] || '0');
        const crO = parseBrazilianCurrency(batchOnlineCrediarioMap[v.id] || '0');

        const clientsVal = parseInt(batchClientesMap[v.id] || '0') || 0;
        const credsVal = parseInt(batchCrediariosMap[v.id] || '0') || 0;

        // Check if seller has a distinct online profile
        const onlineProfile = vendedores.find(
          other => other.id !== v.id &&
                   other.nome.trim().toLowerCase() === v.nome.trim().toLowerCase() &&
                   other.canal === 'Online'
        );

        if (onlineProfile && v.canal === 'Físico') {
          // Physical profile
          const fisTotal = avF + crF;
          if (fisTotal > 0) {
            parsedMap[v.id] = (parsedMap[v.id] || 0) + fisTotal;
            const currentMeta = metas.find(m => m.vendedorId === v.id && m.mes === mesSelecionado);
            if (currentMeta) {
              onSetMeta(
                v.id,
                mesSelecionado,
                currentMeta.valorMeta,
                currentMeta.valorRealizado + fisTotal,
                (currentMeta.valorAVista || 0) + avF,
                (currentMeta.valorCrediario || 0) + crF,
                clientsVal > 0 ? clientsVal : currentMeta.clientesAtendidos,
                currentMeta.metaTicketMedio || 150,
                credsVal > 0 ? credsVal : currentMeta.novosCrediarios
              );
            }
          }

          // Online profile
          const onlTotal = avO + crO;
          if (onlTotal > 0) {
            parsedMap[onlineProfile.id] = (parsedMap[onlineProfile.id] || 0) + onlTotal;
            const onlineMeta = metas.find(m => m.vendedorId === onlineProfile.id && m.mes === mesSelecionado);
            if (onlineMeta) {
              onSetMeta(
                onlineProfile.id,
                mesSelecionado,
                onlineMeta.valorMeta,
                onlineMeta.valorRealizado + onlTotal,
                (onlineMeta.valorAVista || 0) + avO,
                (onlineMeta.valorCrediario || 0) + crO,
                onlineMeta.clientesAtendidos,
                onlineMeta.metaTicketMedio || 150,
                onlineMeta.novosCrediarios
              );
            }
          }
        } else if (!onlineProfile) {
          // Single profile handles both Físico and Online
          const sellerTotal = avF + crF + avO + crO;
          if (sellerTotal > 0 || clientsVal > 0 || credsVal > 0) {
            parsedMap[v.id] = (parsedMap[v.id] || 0) + sellerTotal;
            const currentMeta = metas.find(m => m.vendedorId === v.id && m.mes === mesSelecionado);
            if (currentMeta) {
              onSetMeta(
                v.id,
                mesSelecionado,
                currentMeta.valorMeta,
                currentMeta.valorRealizado + sellerTotal,
                (currentMeta.valorAVista || 0) + (avF + avO),
                (currentMeta.valorCrediario || 0) + (crF + crO),
                clientsVal > 0 ? clientsVal : currentMeta.clientesAtendidos,
                currentMeta.metaTicketMedio || 150,
                credsVal > 0 ? credsVal : currentMeta.novosCrediarios
              );
            }
          }
        } else if (v.canal === 'Online') {
          // Online profile iterated directly
          const onlTotal = avO + crO + avF + crF;
          if (onlTotal > 0 || clientsVal > 0 || credsVal > 0) {
            parsedMap[v.id] = (parsedMap[v.id] || 0) + onlTotal;
            const onlineMeta = metas.find(m => m.vendedorId === v.id && m.mes === mesSelecionado);
            if (onlineMeta) {
              onSetMeta(
                v.id,
                mesSelecionado,
                onlineMeta.valorMeta,
                onlineMeta.valorRealizado + onlTotal,
                (onlineMeta.valorAVista || 0) + (avO + avF),
                (onlineMeta.valorCrediario || 0) + (crO + crF),
                clientsVal > 0 ? clientsVal : onlineMeta.clientesAtendidos,
                onlineMeta.metaTicketMedio || 150,
                credsVal > 0 ? credsVal : onlineMeta.novosCrediarios
              );
            }
          }
        }
      });

      await onSaveBatchDailySales(batchDailyDate, parsedMap);
      setShowBatchSuccess(true);
      setTimeout(() => {
        setShowBatchSuccess(false);
        setShowBatchDailyModal(false);
      }, 1500);
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar vendas do dia.');
    } finally {
      setIsSavingBatch(false);
    }
  };

  // Form Fields - Vendedor
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cargo, setCargo] = useState('Consultor de Vendas');
  const [cor, setCor] = useState(PRESET_COLORS[0]);
  const [canal, setCanal] = useState<'Físico' | 'Online'>('Físico');

  // Form Fields - Meta (Físico / Single Channel)
  const [valorMetaStr, setValorMetaStr] = useState<string>('15000');
  const [valorAVistaStr, setValorAVistaStr] = useState<string>('0');
  const [valorCrediarioStr, setValorCrediarioStr] = useState<string>('0');

  const [metaMes, setMetaMes] = useState(mesSelecionado || '2026-07');

  // Form Fields - Quick Add Venda do Dia
  const [valorAVistaLancamento, setValorAVistaLancamento] = useState<string>('');
  const [valorCrediarioLancamento, setValorCrediarioLancamento] = useState<string>('');
  const [clientesLancamento, setClientesLancamento] = useState<string>('');
  const [novosCrediariosLancamento, setNovosCrediariosLancamento] = useState<string>('');
  const [metaTicketMedioLancamento, setMetaTicketMedioLancamento] = useState<string>('150');
  const [canalLancamento, setCanalLancamento] = useState<'Físico' | 'Online'>('Físico');
  const [dataLancamento, setDataLancamento] = useState<string>(() => {
    const today = new Date().toISOString().split('T')[0];
    if (today.startsWith(mesSelecionado)) return today;
    return `${mesSelecionado}-01`;
  });

  // Form Fields - Meta Modal
  const [metaTicketMedioInputStr, setMetaTicketMedioInputStr] = useState<string>('150');
  const [clientesAtendidosMetaInput, setClientesAtendidosMetaInput] = useState<number>(0);
  const [novosCrediariosMetaInput, setNovosCrediariosMetaInput] = useState<number>(0);

  const handleOpenAddForm = () => {
    setNome('');
    setEmail('');
    setTelefone('');
    setCargo('Consultor de Vendas');
    setCor(PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]);
    setCanal('Físico');
    setShowAddForm(true);
  };

  const handleOpenEditForm = (v: Vendedor) => {
    setEditingVendedor(v);
    setNome(v.nome);
    setEmail(v.email || '');
    setTelefone(v.telefone || '');
    setCargo(v.cargo || 'Consultor de Vendas');
    setCor(v.cor);
    setCanal(v.canal || 'Físico');
  };

  const handleOpenMetaForm = (vendedorId: string) => {
    if (isMonthClosed) {
      alert('🔒 Mês Encerrado: Este mês foi encerrado pelo gerente. Para alterar metas ou valores, reabra o mês no Gerente +.');
      return;
    }

    const v = vendedores.find(v => v.id === vendedorId);
    if (!v) return;

    const existingMeta = metas.find(m => m.vendedorId === v.id && m.mes === metaMes);
    setValorMetaStr(existingMeta ? existingMeta.valorMeta.toString() : '15000');
    setValorAVistaStr(existingMeta ? (existingMeta.valorAVista || 0).toString() : '0');
    setValorCrediarioStr(existingMeta ? (existingMeta.valorCrediario || 0).toString() : '0');
    setMetaTicketMedioInputStr(existingMeta?.metaTicketMedio ? existingMeta.metaTicketMedio.toString() : '150');
    setClientesAtendidosMetaInput(existingMeta?.clientesAtendidos || 0);
    setNovosCrediariosMetaInput(existingMeta?.novosCrediarios || 0);

    setShowMetaForm({
      vendedorId: v.id,
      mes: metaMes
    });
  };

  const handleOpenQuickAdd = (vendedorId: string, nomeVendedor: string, corVendedor: string) => {
    if (isMonthClosed) {
      alert('🔒 Mês Encerrado: Este mês foi encerrado pelo gerente. Para registrar novos lançamentos, reabra o mês no Gerente +.');
      return;
    }

    setValorAVistaLancamento('');
    setValorCrediarioLancamento('');
    setClientesLancamento('');
    setNovosCrediariosLancamento('');

    const existingMetaObj = metas.find(m => m.vendedorId === vendedorId && m.mes === mesSelecionado);
    setMetaTicketMedioLancamento(existingMetaObj?.metaTicketMedio ? existingMetaObj.metaTicketMedio.toString() : '150');

    const today = new Date().toISOString().split('T')[0];
    if (today.startsWith(mesSelecionado)) {
      setDataLancamento(today);
    } else {
      setDataLancamento(`${mesSelecionado}-01`);
    }
    
    const vObj = vendedores.find(v => v.id === vendedorId);
    if (!vObj) return;

    setCanalLancamento(vObj.canal || 'Físico');

    setShowQuickAdd({
      vendedorId,
      nomeVendedor,
      cor: corVendedor
    });
  };

  const handleSaveVendedor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;

    if (editingVendedor) {
      onEditVendedor({
        ...editingVendedor,
        nome: nome.trim(),
        email: email.trim(),
        telefone: telefone.trim(),
        cargo: cargo.trim() || 'Consultor de Vendas',
        cor,
        canal,
        avatar: nome.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
      });
      setEditingVendedor(null);
    } else {
      onAddVendedor({
        nome: nome.trim(),
        email: email.trim(),
        telefone: telefone.trim(),
        cargo: cargo.trim() || 'Consultor de Vendas',
        cor,
        avatar: nome.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase(),
        canal
      });
      setShowAddForm(false);
    }

    // Reset
    setNome('');
    setEmail('');
    setTelefone('');
    setCargo('Consultor de Vendas');
  };

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!showMetaForm) return;

    const vObj = vendedores.find(v => v.id === showMetaForm.vendedorId);
    if (vObj) {
      const vMetaVal = parseBrazilianCurrency(valorMetaStr);
      const vAVistaVal = parseBrazilianCurrency(valorAVistaStr);
      const vCrediarioVal = parseBrazilianCurrency(valorCrediarioStr);
      const vMetaTMVal = parseBrazilianCurrency(metaTicketMedioInputStr) || 150;
      const totalReal = vAVistaVal + vCrediarioVal;

      onSetMeta(
        vObj.id, 
        showMetaForm.mes, 
        vMetaVal, 
        totalReal, 
        vAVistaVal, 
        vCrediarioVal,
        clientesAtendidosMetaInput,
        vMetaTMVal,
        novosCrediariosMetaInput
      );
    }

    setShowMetaForm(null);
  };

  const handleSaveQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showQuickAdd) return;

    const addAV = parseBrazilianCurrency(valorAVistaLancamento);
    const addCr = parseBrazilianCurrency(valorCrediarioLancamento);
    const addClientes = parseInt(clientesLancamento) || 0;
    const addNovosCreds = parseInt(novosCrediariosLancamento) || 0;
    const targetMetaTM = parseBrazilianCurrency(metaTicketMedioLancamento) || 150;

    const totalAdd = addAV + addCr;

    if (totalAdd <= 0 && addClientes <= 0 && addNovosCreds <= 0) {
      setShowQuickAdd(null);
      return;
    }

    // Determine target salesperson profile ID based on selected channel
    let targetId = showQuickAdd.vendedorId;
    const clickedVendedor = vendedores.find(v => v.id === targetId);
    if (clickedVendedor && clickedVendedor.canal !== canalLancamento) {
      // Look for profile with same name but selected channel
      const targetVendedor = vendedores.find(
        v => v.nome.trim().toLowerCase() === clickedVendedor.nome.trim().toLowerCase() && 
             v.canal === canalLancamento
      );
      if (targetVendedor) {
        targetId = targetVendedor.id;
      }
    }

    if (targetId) {
      const existingMetaObj = metas.find(m => m.vendedorId === targetId && m.mes === mesSelecionado);
      
      const valorMetaVal = existingMetaObj ? existingMetaObj.valorMeta : 15000;
      const currentAVista = existingMetaObj ? (existingMetaObj.valorAVista || 0) : 0;
      const currentCrediario = existingMetaObj ? (existingMetaObj.valorCrediario || 0) : 0;
      const currentClientes = existingMetaObj ? (existingMetaObj.clientesAtendidos || 0) : 0;
      const currentNovosCreds = existingMetaObj ? (existingMetaObj.novosCrediarios || 0) : 0;

      const novoAVista = currentAVista + addAV;
      const novoCrediario = currentCrediario + addCr;
      const novoRealizado = novoAVista + novoCrediario;

      const newClientesTotal = currentClientes + addClientes;
      const newNovosCredsTotal = currentNovosCreds + addNovosCreds;

      // 1. Update monthly meta
      onSetMeta(
        targetId,
        mesSelecionado,
        valorMetaVal,
        novoRealizado,
        novoAVista,
        novoCrediario,
        newClientesTotal,
        targetMetaTM,
        newNovosCredsTotal
      );

      // 2. Also register daily sale for the specified date
      if (totalAdd > 0 && (onAddRecebimento || onSaveBatchDailySales)) {
        const existingRec = recebimentos.find(r => r.vendedorId === targetId && r.data === dataLancamento);
        const newDailyVal = (existingRec ? existingRec.valor : 0) + totalAdd;
        
        if (onSaveBatchDailySales) {
          await onSaveBatchDailySales(dataLancamento, { [targetId]: newDailyVal });
        } else if (onAddRecebimento) {
          onAddRecebimento({
            vendedorId: targetId,
            data: dataLancamento,
            valor: totalAdd,
            descricao: `Venda Diária (${dataLancamento.split('-').reverse().join('/')})`,
            formaPagamento: 'Outro'
          });
        }
      }
    }

    setShowQuickAdd(null);
  };

  const handleMesChangeForMeta = (mes: string, vendedorId: string) => {
    setMetaMes(mes);
    
    const v = vendedores.find(v => v.id === vendedorId);
    if (!v) return;

    const existingMeta = metas.find(m => m.vendedorId === v.id && m.mes === mes);
    setValorMetaStr(existingMeta ? existingMeta.valorMeta.toString() : '15000');
    setValorAVistaStr(existingMeta ? (existingMeta.valorAVista || 0).toString() : '0');
    setValorCrediarioStr(existingMeta ? (existingMeta.valorCrediario || 0).toString() : '0');
    setMetaTicketMedioInputStr(existingMeta?.metaTicketMedio ? existingMeta.metaTicketMedio.toString() : '150');

    setShowMetaForm(prev => prev ? {
      ...prev,
      mes
    } : null);
  };

  // Balance calculation helper
  const getBalanceStatus = (aVista: number, crediario: number) => {
    const total = aVista + crediario;
    if (total === 0) {
      return {
        pctAV: 0,
        pctCr: 0,
        label: 'Sem vendas lançadas',
        type: 'neutral',
        color: 'text-slate-400 bg-slate-50 border-slate-150',
        suggestion: 'Lance vendas à vista e crediário para mensurar o equilíbrio de faturamento.'
      };
    }
    
    const pctAV = (aVista / total) * 100;
    const pctCr = (crediario / total) * 100;

    if (pctAV >= 40 && pctAV <= 60) {
      return {
        pctAV,
        pctCr,
        label: 'Equilibrado (Meta 50/50)',
        type: 'balanced',
        color: 'text-emerald-700 bg-emerald-500/10 border-emerald-500/20',
        suggestion: 'Proporção ideal alcançada! Excelente equilíbrio de fluxo de caixa.'
      };
    } else if (pctAV < 40) {
      return {
        pctAV,
        pctCr,
        label: 'Foco em Vendas À Vista',
        type: 'high-crediario',
        color: 'text-amber-700 bg-amber-500/10 border-amber-500/20',
        suggestion: `Vendas no Crediário estão elevadas (${pctCr.toFixed(0)}%). Foque em impulsionar o faturamento à vista para liquidez de caixa.`
      };
    } else {
      return {
        pctAV,
        pctCr,
        label: 'Foco em Vendas no Crediário',
        type: 'high-avista',
        color: 'text-sky-700 bg-sky-500/10 border-sky-500/20',
        suggestion: `Vendas À Vista estão altas (${pctAV.toFixed(0)}%). Apresente as facilidades de parcelamento para aumentar o ticket médio.`
      };
    }
  };

  // Process and compute sellers
  const displayedSellersData = React.useMemo(() => {
    return vendedores.map(v => {
      const metaDoMes = metas.find(m => m.vendedorId === v.id && m.mes === mesSelecionado);
      const metaVal = metaDoMes ? metaDoMes.valorMeta : 0;
      const realizadoVal = metaDoMes ? metaDoMes.valorRealizado : 0;
      const aVistaVal = metaDoMes ? (metaDoMes.valorAVista || 0) : 0;
      const crediarioVal = metaDoMes ? (metaDoMes.valorCrediario || 0) : 0;
      const pct = metaVal > 0 ? (realizadoVal / metaVal) * 100 : 0;

      return {
        id: v.id,
        nome: v.nome,
        email: v.email,
        cargo: v.cargo || 'Consultor',
        cor: v.cor,
        avatar: v.avatar || v.nome.slice(0, 2).toUpperCase(),
        canal: v.canal || 'Físico',
        metaDoMes,
        metaVal,
        realizadoVal,
        aVistaVal,
        crediarioVal,
        pct,
        vendedorObj: v
      };
    });
  }, [vendedores, metas, mesSelecionado]);

  // Framer Motion variants for stagger
  const listContainerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 16, scale: 0.98 },
    show: { 
      opacity: 1, 
      y: 0, 
      scale: 1,
      transition: {
        type: 'spring',
        stiffness: 280,
        damping: 24
      }
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Lock Banner if month is closed */}
      {isMonthClosed && (
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-slate-900/90 border border-amber-500/30 p-4 rounded-2xl flex items-center justify-between gap-3 text-amber-900 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500 text-slate-950 font-black shrink-0">
              <Lock className="w-4 h-4 stroke-[2.5px]" />
            </div>
            <div>
              <span className="text-xs font-black text-amber-900 block">Mês Comercial Encerrado ({formatMonthFull(mesSelecionado)})</span>
              <span className="text-[11px] font-medium text-amber-800/80 block">As metas e lançamentos de vendas deste mês estão travados contra alterações.</span>
            </div>
          </div>
          <span className="hidden sm:inline-flex px-3 py-1 bg-amber-500/20 text-amber-900 border border-amber-500/30 text-[10px] font-black rounded-full uppercase tracking-wider whitespace-nowrap">
            Modo Leitura
          </span>
        </div>
      )}

      {/* iOS Inspired Glass header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Users className="w-5.5 h-5.5 text-indigo-600" />
            Equipe & Metas de Vendas
          </h2>
          <p className="text-slate-500 text-xs font-medium">
            Gerencie colaboradores, estipule metas mensais e acompanhe a proporção entre vendas <span className="text-emerald-600 font-bold">À Vista</span> e <span className="text-indigo-600 font-bold">Crediário</span>.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenBatchModal}
            className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-xs rounded-xl px-4 py-2.5 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
          >
            <Calendar className="w-4 h-4 stroke-[2.5px]" />
            <span>Alimentar Vendas do Dia</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenAddForm}
            className="bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl px-4 py-2.5 flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer shadow-sm shadow-slate-950/10"
          >
            <Plus className="w-4 h-4 stroke-[3px]" />
            <span>Adicionar Colaborador</span>
          </motion.button>
        </div>
      </div>

      {/* Grid of Sellers with Staggered animations */}
      <motion.div 
        variants={listContainerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start"
      >
        {displayedSellersData.map(item => {
          const balance = getBalanceStatus(item.aVistaVal, item.crediarioVal);
          const isExpanded = !!expandedSellers[item.id];

          return (
            <motion.div
              key={item.id}
              variants={cardVariants}
              layout
              className={`bg-white rounded-[24px] border border-slate-200 transition-all duration-300 relative overflow-hidden flex flex-col justify-between p-4 cursor-pointer hover:border-slate-300 hover:shadow-md ${
                isExpanded ? 'shadow-md border-slate-300' : 'shadow-xs'
              }`}
              onClick={() => {
                if (!isExpanded) {
                  toggleExpand(item.id);
                }
              }}
            >
              {/* Colored aesthetic subtle top bar indicator */}
              <div 
                className="absolute top-0 left-0 right-0 h-1" 
                style={{ backgroundColor: item.cor }}
              />

              <div className="w-full space-y-3">
                {/* Header section of individual card */}
                <div 
                  className="flex items-center justify-between gap-3 select-none w-full"
                  onClick={(e) => {
                    if (isExpanded) {
                      e.stopPropagation();
                      toggleExpand(item.id);
                    }
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {/* Compact Avatar */}
                    <div 
                      className="relative p-0.5 rounded-full flex items-center justify-center shrink-0"
                      style={{ border: `1.5px solid ${item.cor}25` }}
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black text-white shadow-inner relative"
                        style={{ 
                          background: `linear-gradient(135deg, ${item.cor}, ${item.cor}dd)`,
                        }}
                      >
                        {item.avatar}
                        
                        {item.pct >= 100 && (
                          <span className="absolute -top-0.5 -right-0.5 bg-amber-500 text-white rounded-full p-0.5 shadow-sm border border-white">
                            <Flame className="w-2 h-2 fill-white" />
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-xs font-black text-slate-800 tracking-tight truncate">
                          {item.nome}
                        </h3>
                        {item.canal === 'Online' ? (
                          <span className="text-[7.5px] font-extrabold text-cyan-600 bg-cyan-50 px-1 py-0.5 rounded-sm border border-cyan-150/40 shrink-0">
                            ON
                          </span>
                        ) : (
                          <span className="text-[7.5px] font-extrabold text-blue-600 bg-blue-50 px-1 py-0.5 rounded-sm border border-blue-150/40 shrink-0">
                            LOJA
                          </span>
                        )}
                      </div>
                      <p className="text-[9px] text-slate-400 font-extrabold tracking-wide uppercase truncate">
                        {item.cargo}
                      </p>
                    </div>
                  </div>

                  {/* Actions & Target comparison */}
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <div className="text-right flex flex-col justify-center">
                      <span className="text-xs font-black text-slate-800">
                        {formatCurrency(item.realizadoVal)}
                      </span>
                      <span className="text-[8.5px] font-semibold text-slate-400">
                        de {formatCurrency(item.metaVal)}
                      </span>
                    </div>

                    {/* Tiny action buttons */}
                    <div className="flex items-center gap-1">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenQuickAdd(item.id, item.nome, item.cor);
                        }}
                        title="Lançar Venda do Dia"
                        className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-[10px] px-2 py-1 rounded-lg transition-all flex items-center gap-1 shadow-2xs cursor-pointer"
                      >
                        <Plus className="w-3 h-3 stroke-[3px]" />
                        <span>Venda</span>
                      </motion.button>

                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditForm(item.vendedorObj);
                        }}
                        title="Editar"
                        className="p-1 hover:bg-slate-50 text-slate-400 hover:text-slate-700 rounded-md transition-colors border border-slate-100"
                      >
                        <Edit2 className="w-3 h-3" />
                      </motion.button>
                      
                      {deleteConfirmId === item.id ? (
                        <div className="flex items-center gap-0.5 bg-rose-50 border border-rose-100 rounded-md p-0.5">
                          <motion.button
                            whileTap={{ scale: 0.9 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteVendedor(item.id);
                              setDeleteConfirmId(null);
                            }}
                            className="p-0.5 bg-rose-600 text-white rounded-md hover:bg-rose-700 transition-colors shadow-2xs"
                          >
                            <Check className="w-2.5 h-2.5" />
                          </motion.button>
                          <motion.button
                            whileTap={{ scale: 0.9 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmId(null);
                            }}
                            className="p-0.5 bg-slate-200 text-slate-600 rounded-md hover:bg-slate-300 transition-colors"
                          >
                            <X className="w-2.5 h-2.5" />
                          </motion.button>
                        </div>
                      ) : (
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirmId(item.id);
                          }}
                          title="Remover"
                          className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-md transition-colors border border-slate-100"
                        >
                          <Trash2 className="w-3 h-3" />
                        </motion.button>
                      )}

                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(item.id);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors ml-0.5"
                      >
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </motion.button>
                    </div>
                  </div>
                </div>

                {/* Row 2: Integrated Progress Bar with Percentage */}
                <div className="w-full">
                  <div className="relative w-full h-4 bg-slate-100 rounded-full overflow-hidden flex items-center">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(item.pct, 100)}%` }}
                      transition={{ type: 'spring', stiffness: 100, damping: 15 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: item.cor }}
                    />
                    <div className="absolute inset-0 flex items-center justify-between px-3 text-[8px] font-black pointer-events-none">
                      <span className={item.pct > 20 ? 'text-white font-extrabold uppercase tracking-wider' : 'text-slate-500 font-extrabold uppercase tracking-wider'}>
                        Atingimento
                      </span>
                      <span className={item.pct > 85 ? 'text-white font-black' : 'text-slate-800 font-black'}>
                        {item.pct.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Row 3: Small compact chips for À Vista and Crediário */}
                <div className="flex items-center justify-between w-full text-[9px] pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-[8px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/15 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-emerald-500" />
                      Vista: {formatCurrency(item.aVistaVal)}
                    </span>
                    <span className="font-extrabold text-[8px] px-1.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 border border-indigo-500/15 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-indigo-500" />
                      Crediário: {formatCurrency(item.crediarioVal)}
                    </span>
                  </div>

                  {!isExpanded && (
                    <span className={`text-[7.5px] font-black px-1.5 py-0.5 rounded-md border ${balance.color} shrink-0`}>
                      {balance.type === 'balanced' ? 'Ideal 50/50' : balance.type === 'high-avista' ? 'Mais Vista' : 'Mais Crediário'}
                    </span>
                  )}
                </div>

                {/* Interactive Apple-style expanded container */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 220, damping: 25 }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-3.5 mt-3 pt-3 border-t border-slate-100">
                        
                        {/* Goals card compartment */}
                        <div className="bg-slate-50/50 rounded-[20px] p-3 border border-slate-150/60 space-y-3 relative group">
                          
                          <div className="flex justify-between items-center pb-0.5">
                            <span className="text-[10px] font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                              <Target className="w-3.5 h-3.5 text-indigo-500" />
                              Meta de {formatMonthFull(mesSelecionado)}
                            </span>

                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleOpenMetaForm(item.id)}
                              className="bg-white hover:bg-slate-50 text-slate-700 font-extrabold text-[9px] px-2.5 py-1.5 rounded-lg border border-slate-200 transition-all flex items-center gap-1 cursor-pointer shadow-3xs"
                            >
                              <Edit2 className="w-2.5 h-2.5 text-slate-500" />
                              <span>Ajustar Meta</span>
                            </motion.button>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="bg-white p-2.5 rounded-xl border border-slate-200/40">
                              <span className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider block">Meta Prevista</span>
                              <p className="text-xs font-black text-slate-800 mt-0.5">
                                {item.metaVal > 0 ? formatCurrency(item.metaVal) : 'R$ 0,00'}
                              </p>
                            </div>
                            <div className="bg-white p-2.5 rounded-xl border border-slate-200/40">
                              <span className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider block">Faturado Real</span>
                              <p className="text-xs font-black text-indigo-600 mt-0.5">
                                {item.realizadoVal > 0 ? formatCurrency(item.realizadoVal) : 'R$ 0,00'}
                              </p>
                            </div>
                          </div>

                          {/* Cash & Installment Division Panel */}
                          <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                            <div className="flex justify-between items-center">
                              <span className="text-[8.5px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                <Layers className="w-3 h-3 text-slate-400" />
                                Divisão de Vendas (Ideal 50% / 50%)
                              </span>
                              <span className={`text-[8px] font-black px-2 py-0.5 rounded-full border ${balance.color}`}>
                                {balance.label}
                              </span>
                            </div>

                            {/* Symmetrical comparative numbers cards */}
                            <div className="grid grid-cols-2 gap-2">
                              <div className="bg-white p-2 rounded-xl border border-slate-100">
                                <span className="text-[8px] font-extrabold text-emerald-600 uppercase block tracking-wider">À Vista</span>
                                <div className="flex items-baseline gap-1 mt-0.5 flex-wrap">
                                  <span className="font-extrabold text-slate-700 text-[10px]">{formatCurrency(item.aVistaVal)}</span>
                                  <span className="text-[8.5px] font-black text-emerald-600">({balance.pctAV.toFixed(0)}%)</span>
                                </div>
                              </div>
                              <div className="bg-white p-2 rounded-xl border border-slate-100">
                                <span className="text-[8px] font-extrabold text-indigo-600 uppercase block tracking-wider">Crediário</span>
                                <div className="flex items-baseline gap-1 mt-0.5 flex-wrap">
                                  <span className="font-extrabold text-slate-700 text-[10px]">{formatCurrency(item.crediarioVal)}</span>
                                  <span className="text-[8.5px] font-black text-indigo-600">({balance.pctCr.toFixed(0)}%)</span>
                                </div>
                              </div>
                            </div>

                            {/* Dual-colored Proportion Meter */}
                            <div className="space-y-1">
                              <div className="relative w-full h-2.5 bg-slate-100 rounded-full flex overflow-hidden border border-slate-200/40">
                                {/* Centered 50/50 balance visual hairline anchor */}
                                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white z-10" />
                                
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${balance.pctAV}%` }}
                                  className="h-full bg-emerald-500 relative"
                                  title={`À Vista: ${balance.pctAV.toFixed(0)}%`}
                                />
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${balance.pctCr}%` }}
                                  className="h-full bg-indigo-500 relative"
                                  title={`Crediário: ${balance.pctCr.toFixed(0)}%`}
                                />
                              </div>
                              
                              <div className="flex justify-between items-center text-[8px] font-extrabold tracking-wider text-slate-400 px-0.5 uppercase">
                                <span className="text-emerald-600">À Vista ({balance.pctAV.toFixed(0)}%)</span>
                                <span className="text-indigo-600">Crediário ({balance.pctCr.toFixed(0)}%)</span>
                              </div>
                            </div>

                            {/* Proactive insight box */}
                            <div className="text-[10px] text-slate-600 leading-relaxed bg-white p-2.5 rounded-xl border border-slate-100 flex items-start gap-1.5">
                              <span className="text-indigo-500 font-extrabold shrink-0">💡 Dica:</span>
                              <p className="font-medium italic text-slate-500 leading-normal">{balance.suggestion}</p>
                            </div>
                          </div>

                          {/* Indicadores de Ticket Médio e Aberturas de Crediário */}
                          {(() => {
                            const clientsCount = item.metaObj?.clientesAtendidos || 0;
                            const metaTM = item.metaObj?.metaTicketMedio || 150;
                            const novosCreds = item.metaObj?.novosCrediarios || 0;

                            const ticketBonusInfo = calculateTicketMedioBonus(item.realizadoVal, clientsCount, metaTM);
                            const crediarioBonusVal = calculateCrediarioBonus(novosCreds);
                            const totalBonusVal = ticketBonusInfo.bonus + crediarioBonusVal;

                            return (
                              <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                                <div className="flex justify-between items-center">
                                  <span className="text-[8.5px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1">
                                    <Trophy className="w-3 h-3 text-amber-500" />
                                    Métricas de Desempenho & Premiações Extra
                                  </span>
                                  {totalBonusVal > 0 && (
                                    <span className="text-[8.5px] font-black px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 flex items-center gap-1">
                                      <Gift className="w-3 h-3 text-emerald-600" />
                                      + {formatCurrency(totalBonusVal)} no Mês
                                    </span>
                                  )}
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  {/* Ticket Médio Box */}
                                  <div className="bg-white p-2.5 rounded-xl border border-slate-100 space-y-1">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider">Ticket Médio</span>
                                      <span className="text-[8px] font-extrabold text-slate-400">Meta R$ {metaTM.toFixed(0)}</span>
                                    </div>
                                    <p className="text-xs font-black text-slate-800">
                                      {formatCurrency(ticketBonusInfo.ticketMedio)}
                                    </p>
                                    <p className="text-[8.5px] text-slate-500 font-medium flex items-center gap-1">
                                      <UserCheck className="w-2.5 h-2.5 text-indigo-500" />
                                      {clientsCount} cliente{clientsCount === 1 ? '' : 's'} atendido{clientsCount === 1 ? '' : 's'}
                                    </p>
                                    {ticketBonusInfo.bonus > 0 ? (
                                      <div className="mt-1 bg-amber-50 border border-amber-200/80 rounded-lg p-1 text-[8px] font-black text-amber-800 flex items-center gap-1">
                                        <Trophy className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                                        <span>+{ticketBonusInfo.percentAbove.toFixed(0)}% Meta | Bônus {formatCurrency(ticketBonusInfo.bonus)}</span>
                                      </div>
                                    ) : (
                                      <div className="mt-1 text-[7.5px] text-slate-400 font-medium italic">
                                        Atingindo +10% da meta ganha R$ 50,00
                                      </div>
                                    )}
                                  </div>

                                  {/* Novos Crediários Box */}
                                  <div className="bg-white p-2.5 rounded-xl border border-slate-100 space-y-1">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider">Crediários Novos</span>
                                      <span className="text-[8px] font-extrabold text-indigo-600">Novos Clientes</span>
                                    </div>
                                    <p className="text-xs font-black text-slate-800 flex items-baseline gap-1">
                                      {novosCreds} <span className="text-[9px] font-extrabold text-slate-500">aberturas</span>
                                    </p>
                                    <p className="text-[8.5px] text-slate-500 font-medium flex items-center gap-1">
                                      <CreditCard className="w-2.5 h-2.5 text-emerald-500" />
                                      Bônus: <strong className="text-emerald-700">{formatCurrency(crediarioBonusVal)}</strong>
                                    </p>
                                    {novosCreds >= 6 ? (
                                      <div className="mt-1 bg-emerald-50 border border-emerald-200/80 rounded-lg p-1 text-[8px] font-black text-emerald-800 flex items-center gap-1">
                                        <Sparkles className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                                        <span>Premiação ativa ({formatCurrency(crediarioBonusVal)})</span>
                                      </div>
                                    ) : (
                                      <div className="mt-1 text-[7.5px] text-slate-400 font-medium italic">
                                        De 6 a 19 aberturas gera bonificação
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })()}

                          {/* Add Daily Sale Interactive Action button */}
                          <div className="pt-2.5 border-t border-slate-100">
                            <motion.button
                              whileHover={{ scale: 1.01, filter: 'brightness(1.03)' }}
                              whileTap={{ scale: 0.99 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenQuickAdd(item.id, item.nome, item.cor);
                              }}
                              style={{ backgroundColor: item.cor }}
                              className="w-full py-2.5 text-white text-[10px] font-black rounded-xl shadow-xs active:scale-[0.98] transition-all duration-150 cursor-pointer flex items-center justify-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[3px]" />
                              <span>Alimentar Venda do Dia</span>
                            </motion.button>
                          </div>
                        </div>

                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Edit/Add Vendedor Modal Overlay (iOS Glass Sheet style) */}
      <AnimatePresence>
        {(showAddForm || editingVendedor) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              className="bg-white rounded-3xl p-6 shadow-2xl w-full max-w-md border border-slate-100 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">
                    {editingVendedor ? 'Editar Cadastro Comercial' : 'Novo Cadastro Comercial'}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Ficha do Colaborador</p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    setShowAddForm(false);
                    setEditingVendedor(null);
                  }}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors cursor-pointer border border-slate-100"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>

              <form onSubmit={handleSaveVendedor} className="space-y-4">
                <div>
                  <label htmlFor="form-nome" className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Nome Completo</label>
                  <input
                    id="form-nome"
                    type="text"
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Ana Clara Silva"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-hidden text-slate-800 placeholder-slate-400 shadow-3xs transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="form-cargo" className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Cargo / Atribuição</label>
                  <input
                    id="form-cargo"
                    type="text"
                    value={cargo}
                    onChange={(e) => setCargo(e.target.value)}
                    placeholder="Ex: Consultor de Vendas ou Supervisor"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-hidden text-slate-800 placeholder-slate-400 shadow-3xs transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="form-email" className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">E-mail de Contato (Opcional)</label>
                  <input
                    id="form-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Ex: ana.silva@empresa.com"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-hidden text-slate-800 placeholder-slate-400 shadow-3xs transition-all"
                  />
                </div>

                <div>
                  <label htmlFor="form-telefone" className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">WhatsApp / Celular (Opcional)</label>
                  <input
                    id="form-telefone"
                    type="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="Ex: (11) 99999-8888"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-hidden text-slate-800 placeholder-slate-400 shadow-3xs transition-all"
                  />
                </div>

                {/* Canal de Atuação Segmented Control */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">Canal de Vendas Atribuído</label>
                  <SegmentedControl<'Físico' | 'Online'>
                    options={['Físico', 'Online']}
                    selected={canal}
                    onChange={setCanal}
                    getLabel={(val) => val === 'Físico' ? 'Loja Física' : 'Online / Whats'}
                    getIcon={(val) => val === 'Físico' ? <Building2 className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                  />
                </div>

                {/* Color Palette Picker with dynamic concentric focus rings */}
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1">
                    <Palette className="w-3.5 h-3.5 text-slate-400" />
                    Identidade Visual (Cor do Gráfico)
                  </label>
                  <div className="grid grid-cols-8 gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200/40">
                    {PRESET_COLORS.map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCor(c)}
                        className={`w-7 h-7 rounded-full border-2 transition-all relative flex items-center justify-center ${cor === c ? 'scale-110 shadow-sm border-slate-800' : 'border-transparent hover:scale-105'}`}
                        style={{ backgroundColor: c }}
                      >
                        {cor === c && (
                          <div className="w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setEditingVendedor(null);
                    }}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Salvar Colaborador
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Set Meta Modal overlay (iOS Glass Sheet style) */}
      <AnimatePresence>
        {showMetaForm && (() => {
          const currentVendedor = vendedores.find(v => v.id === showMetaForm.vendedorId);
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
              <motion.div
                initial={{ scale: 0.96, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.96, opacity: 0, y: 12 }}
                transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                className="bg-white rounded-3xl p-6 shadow-2xl w-full max-w-md border border-slate-100 max-h-[92vh] overflow-y-auto"
              >
                <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-black text-slate-800 tracking-tight">Estipular Meta Mensal</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                      Colaborador:{' '}
                      <span className="font-extrabold text-slate-700" style={{ color: currentVendedor?.cor }}>
                        {currentVendedor?.nome}
                      </span>
                    </p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowMetaForm(null)}
                    className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors cursor-pointer border border-slate-100"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                </div>

                <form onSubmit={handleSaveMeta} className="space-y-4">
                  <div>
                    <label htmlFor="meta-mes" className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Período de Apuração (Mês)
                    </label>
                    <input
                      id="meta-mes"
                      type="month"
                      required
                      value={metaMes}
                      onChange={(e) => handleMesChangeForMeta(e.target.value, showMetaForm.vendedorId)}
                      className="w-full bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 text-xs font-black focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-hidden text-slate-800 shadow-3xs"
                    />
                  </div>

                  <div className="bg-indigo-50/30 p-4 rounded-2xl border border-indigo-100/60 space-y-4.5">
                    <div className="flex items-center gap-1.5 border-b border-indigo-100/40 pb-2 mb-1.5">
                      {currentVendedor?.canal === 'Online' ? (
                        <>
                          <Smartphone className="w-4 h-4 text-cyan-600" />
                          <h4 className="text-[10px] font-black text-cyan-800 uppercase tracking-wider">📱 Atuação Online & WhatsApp</h4>
                        </>
                      ) : (
                        <>
                          <Building2 className="w-4 h-4 text-blue-600" />
                          <h4 className="text-[10px] font-black text-blue-800 uppercase tracking-wider">🏬 Atuação Loja Física</h4>
                        </>
                      )}
                    </div>

                    <div>
                      <label htmlFor="meta-valor" className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Meta de Vendas (R$)</label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">R$</span>
                        <input
                          id="meta-valor"
                          type="text"
                          required
                          value={valorMetaStr}
                          onChange={(e) => setValorMetaStr(e.target.value)}
                          placeholder="Ex: 15.000,00"
                          className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-hidden text-slate-800 font-extrabold shadow-3xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="meta-ticket-medio" className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Meta Ticket Médio (R$)</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">R$</span>
                          <input
                            id="meta-ticket-medio"
                            type="text"
                            value={metaTicketMedioInputStr}
                            onChange={(e) => setMetaTicketMedioInputStr(e.target.value)}
                            placeholder="Ex: 1.476,39"
                            className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-2.5 py-2 text-xs focus:ring-2 focus:ring-indigo-500/20 text-slate-800 font-extrabold shadow-3xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="meta-clientes" className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Clientes Atendidos</label>
                        <input
                          id="meta-clientes"
                          type="number"
                          min="0"
                          value={clientesAtendidosMetaInput || ''}
                          onChange={(e) => setClientesAtendidosMetaInput(Number(e.target.value))}
                          placeholder="Ex: 50"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500/20 text-slate-800 font-extrabold shadow-3xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="meta-novos-crediarios" className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                        <span>Novos Crediários (Aberturas)</span>
                        <span className="text-[8px] text-indigo-600 font-extrabold lowercase">bonificação ativa</span>
                      </label>
                      <input
                        id="meta-novos-crediarios"
                        type="number"
                        min="0"
                        value={novosCrediariosMetaInput || ''}
                        onChange={(e) => setNovosCrediariosMetaInput(Number(e.target.value))}
                        placeholder="Ex: 10 novos clientes"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500/20 text-slate-800 font-extrabold shadow-3xs"
                      />
                    </div>

                    <div>
                      <label htmlFor="meta-avista" className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Faturado Acumulado À Vista (R$)</label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">R$</span>
                        <input
                          id="meta-avista"
                          type="text"
                          required
                          value={valorAVistaStr}
                          onChange={(e) => setValorAVistaStr(e.target.value)}
                          placeholder="Ex: 8.000,00"
                          className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-hidden text-slate-800 font-extrabold shadow-3xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="meta-crediario" className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">Faturado Acumulado Crediário (R$)</label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">R$</span>
                        <input
                          id="meta-crediario"
                          type="text"
                          required
                          value={valorCrediarioStr}
                          onChange={(e) => setValorCrediarioStr(e.target.value)}
                          placeholder="Ex: 7.000,00"
                          className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-hidden text-slate-800 font-extrabold shadow-3xs"
                        />
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-indigo-100 flex justify-between items-center text-xs">
                      <span className="font-extrabold text-slate-500">Realizado Comercial Total:</span>
                      <span className="font-black text-indigo-600">{formatCurrency(parseBrazilianCurrency(valorAVistaStr) + parseBrazilianCurrency(valorCrediarioStr))}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setShowMetaForm(null)}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Salvar Planejamento
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* Quick Add Daily Sale Modal Overlay */}
      <AnimatePresence>
        {showQuickAdd && (() => {
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
              <motion.div
                initial={{ scale: 0.96, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.96, opacity: 0, y: 12 }}
                transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                className="bg-white rounded-3xl p-6 shadow-2xl w-full max-w-md border border-slate-100 max-h-[92vh] overflow-y-auto"
              >
                <div className="flex justify-between items-center mb-5 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                      <Sparkles className="w-5 h-5 text-indigo-500" />
                      Alimentar Venda do Dia
                    </h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">
                      Colaborador:{' '}
                      <span className="font-black" style={{ color: showQuickAdd.cor }}>
                        {showQuickAdd.nomeVendedor}
                      </span>
                    </p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowQuickAdd(null)}
                    className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors cursor-pointer border border-slate-100"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                </div>

                <form onSubmit={handleSaveQuickAdd} className="space-y-4">

                  {/* Date Selection */}
                  <div className="bg-amber-50/60 p-3 rounded-2xl border border-amber-200/70 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wider">Data da Venda:</span>
                    </div>
                    <input
                      type="date"
                      value={dataLancamento}
                      onChange={(e) => setDataLancamento(e.target.value)}
                      className="bg-white border border-amber-300 rounded-xl px-3 py-1.5 text-xs font-black text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-amber-500 shadow-2xs cursor-pointer"
                    />
                  </div>

                  {/* Canal de Venda Segmented Control */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      Origem da Venda (Canal)
                    </label>
                    <SegmentedControl<'Físico' | 'Online'>
                      options={['Físico', 'Online']}
                      selected={canalLancamento}
                      onChange={setCanalLancamento}
                      getLabel={(val) => val === 'Físico' ? 'Loja Física' : 'Online / Whats'}
                      getIcon={(val) => val === 'Físico' ? <Building2 className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                    />
                  </div>

                  {/* Vendas Inputs depending on active canal */}
                  <div className={`p-4 rounded-2xl border space-y-4 transition-all duration-350 ${
                    canalLancamento === 'Online' 
                      ? 'bg-cyan-50/30 border-cyan-100/55' 
                      : 'bg-blue-50/30 border-blue-100/55'
                  }`}>
                    <div className="flex items-center justify-between border-b pb-2 mb-1 border-slate-100">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        {canalLancamento === 'Online' ? <Smartphone className="w-3.5 h-3.5 text-cyan-600" /> : <Building2 className="w-3.5 h-3.5 text-blue-600" />}
                        Lançamento: {canalLancamento === 'Online' ? 'Online / WhatsApp' : 'Loja Física'}
                      </span>
                    </div>

                    <div>
                      <label htmlFor="quick-avista-valor" className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                        <span>Faturar À Vista (R$)</span>
                        <span className="text-[9px] text-slate-400 font-medium lowercase">dinheiro, pix, debito</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">R$</span>
                        <input
                          id="quick-avista-valor"
                          type="text"
                          value={valorAVistaLancamento}
                          onChange={(e) => setValorAVistaLancamento(e.target.value)}
                          placeholder="Ex: 500,00"
                          className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs font-black text-slate-800 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden shadow-3xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="quick-crediario-valor" className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                        <span>Faturar Crediário (R$)</span>
                        <span className="text-[9px] text-slate-400 font-medium lowercase">boleto, crediário, parcelas</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">R$</span>
                        <input
                          id="quick-crediario-valor"
                          type="text"
                          value={valorCrediarioLancamento}
                          onChange={(e) => setValorCrediarioLancamento(e.target.value)}
                          placeholder="Ex: 500,00"
                          className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs font-black text-slate-800 focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden shadow-3xs"
                        />
                      </div>
                    </div>

                    {/* Clientes Atendidos e Aberturas de Crediários neste lançamento */}
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/40">
                      <div>
                        <label htmlFor="quick-clientes" className="block text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">
                          Clientes Atendidos (+)
                        </label>
                        <input
                          id="quick-clientes"
                          type="number"
                          min="0"
                          value={clientesLancamento}
                          onChange={(e) => setClientesLancamento(e.target.value)}
                          placeholder="Ex: 3"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-800 focus:ring-2 focus:ring-indigo-500/20 shadow-3xs"
                        />
                      </div>

                      <div>
                        <label htmlFor="quick-novos-crediarios" className="block text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">
                          Novos Crediários (+)
                        </label>
                        <input
                          id="quick-novos-crediarios"
                          type="number"
                          min="0"
                          value={novosCrediariosLancamento}
                          onChange={(e) => setNovosCrediariosLancamento(e.target.value)}
                          placeholder="Ex: 1"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-800 focus:ring-2 focus:ring-indigo-500/20 shadow-3xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Meta de Ticket Médio Target */}
                  <div>
                    <label htmlFor="quick-meta-tm" className="block text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                      <span>Meta do Ticket Médio do Vendedor (R$)</span>
                      <span className="text-[8px] text-amber-600 font-extrabold lowercase">usada no cálculo de bônus</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">R$</span>
                      <input
                        id="quick-meta-tm"
                        type="text"
                        value={metaTicketMedioLancamento}
                        onChange={(e) => setMetaTicketMedioLancamento(e.target.value)}
                        placeholder="Ex: 1.476,39"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2 text-xs font-extrabold text-slate-800 focus:ring-2 focus:ring-amber-500/20 shadow-3xs"
                      />
                    </div>
                  </div>

                  {/* Dynamic Projections Box */}
                  {(() => {
                    const targetId = showQuickAdd.vendedorId;
                    const currentMetaObj = metas.find(m => m.vendedorId === targetId && m.mes === mesSelecionado);
                    
                    const addAV = parseBrazilianCurrency(valorAVistaLancamento);
                    const addCr = parseBrazilianCurrency(valorCrediarioLancamento);
                    const addTotal = addAV + addCr;
                    const addClients = parseInt(clientesLancamento) || 0;
                    const addNovosCreds = parseInt(novosCrediariosLancamento) || 0;

                    const curRealized = currentMetaObj?.valorRealizado || 0;
                    const curClients = currentMetaObj?.clientesAtendidos || 0;
                    const curNovosCreds = currentMetaObj?.novosCrediarios || 0;
                    const targetTM = parseBrazilianCurrency(metaTicketMedioLancamento) || 150;

                    const projRealized = curRealized + addTotal;
                    const projClients = curClients + addClients;
                    const projNovosCreds = curNovosCreds + addNovosCreds;

                    const projTicketInfo = calculateTicketMedioBonus(projRealized, projClients, targetTM);
                    const projCrediarioBonus = calculateCrediarioBonus(projNovosCreds);
                    const projTotalBonus = projTicketInfo.bonus + projCrediarioBonus;

                    return (
                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/70 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1">
                            <Trophy className="w-3.5 h-3.5 text-amber-500" />
                            Projeção do Mês com este Lançamento:
                          </span>
                          {projTotalBonus > 0 && (
                            <span className="text-[9px] font-black text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full border border-emerald-300">
                              + {formatCurrency(projTotalBonus)} Bônus
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="bg-white p-2 rounded-xl border border-slate-100 space-y-0.5">
                            <span className="text-[8px] font-extrabold text-slate-400 uppercase block">Ticket Médio Projetado</span>
                            <p className="font-black text-slate-800 text-xs">
                              {formatCurrency(projTicketInfo.ticketMedio)}
                            </p>
                            <span className="text-[8px] font-bold text-slate-500 block">
                              ({projClients} cliente{projClients === 1 ? '' : 's'})
                            </span>
                            {projTicketInfo.bonus > 0 ? (
                              <div className="text-[7.5px] font-extrabold text-amber-700 mt-0.5">
                                🏆 Bônus: {formatCurrency(projTicketInfo.bonus)} (+{projTicketInfo.percentAbove.toFixed(0)}%)
                              </div>
                            ) : (
                              <div className="text-[7.5px] text-slate-400 font-medium">Meta: {formatCurrency(targetTM)}</div>
                            )}
                          </div>

                          <div className="bg-white p-2 rounded-xl border border-slate-100 space-y-0.5">
                            <span className="text-[8px] font-extrabold text-slate-400 uppercase block">Crediários Abertos</span>
                            <p className="font-black text-indigo-600 text-xs">
                              {projNovosCreds} aberturas
                            </p>
                            <div className="text-[7.5px] font-extrabold text-emerald-700 mt-0.5">
                              💳 Bônus: {formatCurrency(projCrediarioBonus)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="pt-4 border-t border-slate-100 flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setShowQuickAdd(null)}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm shadow-emerald-600/10"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Lançar Vendas
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* Batch Daily Sales Modal Overlay */}
      <AnimatePresence>
        {showBatchDailyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              className="bg-white rounded-3xl p-6 shadow-2xl w-full max-w-lg border border-slate-100 max-h-[92vh] flex flex-col justify-between"
            >
              {/* Modal Header */}
              <div className="flex justify-between items-start pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-xl bg-amber-500 text-white shadow-xs">
                      <Calendar className="w-5 h-5" />
                    </span>
                    <h3 className="text-base font-black text-slate-800 tracking-tight">
                      Alimentar Vendas Diárias
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 font-medium">
                    Informe os valores faturados no final do dia para cada colaborador.
                  </p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowBatchDailyModal(false)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors cursor-pointer border border-slate-100"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>

              {/* Modal Body */}
              <div className="py-4 space-y-4 overflow-y-auto flex-1 my-1 pr-1">
                {/* Date Selection */}
                <div className="bg-amber-50/60 p-3.5 rounded-2xl border border-amber-200/70 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="text-xs font-black text-slate-800 uppercase tracking-wider">Data do Lançamento:</span>
                  </div>
                  <input
                    type="date"
                    value={batchDailyDate}
                    onChange={(e) => setBatchDailyDate(e.target.value)}
                    className="bg-white border border-amber-300 rounded-xl px-3 py-1.5 text-xs font-black text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-amber-500 shadow-2xs cursor-pointer"
                  />
                </div>

                <p className="text-[11px] text-slate-500 font-medium">
                  Vendas do dia <strong className="text-slate-800 font-bold">{batchDailyDate.split('-').reverse().join('/')}</strong> por vendedor:
                </p>

                {/* Seller Inputs List */}
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                  {vendedores.map((v) => {
                    const currentAVF = batchAVistaMap[v.id] || '';
                    const currentCrF = batchCrediarioMap[v.id] || '';
                    const currentAVO = batchOnlineAVistaMap[v.id] || '';
                    const currentCrO = batchOnlineCrediarioMap[v.id] || '';
                    const currentClientes = batchClientesMap[v.id] || '';
                    const currentCrediarios = batchCrediariosMap[v.id] || '';

                    const totalSellerDay = parseBrazilianCurrency(currentAVF) +
                                           parseBrazilianCurrency(currentCrF) +
                                           parseBrazilianCurrency(currentAVO) +
                                           parseBrazilianCurrency(currentCrO);

                    return (
                      <div key={v.id} className="bg-slate-50/80 hover:bg-white p-3.5 rounded-2xl border border-slate-200/60 space-y-2.5 shadow-2xs transition-all">
                        {/* Seller Header */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div 
                              className="w-8 h-8 rounded-xl text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs"
                              style={{ backgroundColor: v.cor || '#6366f1' }}
                            >
                              {v.nome.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="text-xs font-extrabold text-slate-800 block truncate">{v.nome}</span>
                              <span className="text-[10px] text-slate-400 font-semibold block">{v.canal || 'Físico'}</span>
                            </div>
                          </div>

                          {/* Total do Dia Badge */}
                          <div className="text-right shrink-0">
                            <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Total do Dia</span>
                            <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-100/80 inline-block">
                              {formatCurrency(totalSellerDay)}
                            </span>
                          </div>
                        </div>

                        {/* Grid de Lançamento por Modalidade */}
                        <div className="space-y-2 pt-2 border-t border-slate-200/40">
                          {/* Físico / Loja */}
                          <div>
                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                              🛒 Vendas Loja / Físico
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[8.5px] font-bold text-slate-400 mb-0.5">À Vista (R$)</label>
                                <input
                                  type="text"
                                  value={currentAVF}
                                  onChange={(e) => setBatchAVistaMap(prev => ({ ...prev, [v.id]: e.target.value }))}
                                  placeholder="Ex: 500,00"
                                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-extrabold text-slate-800 focus:ring-2 focus:ring-indigo-500 shadow-3xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[8.5px] font-bold text-slate-400 mb-0.5">Crediário (R$)</label>
                                <input
                                  type="text"
                                  value={currentCrF}
                                  onChange={(e) => setBatchCrediarioMap(prev => ({ ...prev, [v.id]: e.target.value }))}
                                  placeholder="Ex: 976,39"
                                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-extrabold text-slate-800 focus:ring-2 focus:ring-indigo-500 shadow-3xs"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Online */}
                          <div>
                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                              🌐 Vendas Online
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[8.5px] font-bold text-slate-400 mb-0.5">À Vista Online (R$)</label>
                                <input
                                  type="text"
                                  value={currentAVO}
                                  onChange={(e) => setBatchOnlineAVistaMap(prev => ({ ...prev, [v.id]: e.target.value }))}
                                  placeholder="Ex: 250,00"
                                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-extrabold text-slate-800 focus:ring-2 focus:ring-amber-500 shadow-3xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[8.5px] font-bold text-slate-400 mb-0.5">Crediário Online (R$)</label>
                                <input
                                  type="text"
                                  value={currentCrO}
                                  onChange={(e) => setBatchOnlineCrediarioMap(prev => ({ ...prev, [v.id]: e.target.value }))}
                                  placeholder="Ex: 300,00"
                                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-extrabold text-slate-800 focus:ring-2 focus:ring-amber-500 shadow-3xs"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Clientes Atendidos & Crediários Novos */}
                          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/30">
                            <div>
                              <label className="block text-[8.5px] font-bold text-slate-400 mb-0.5">Clientes Atendidos (mês)</label>
                              <input
                                type="number"
                                min="0"
                                value={currentClientes}
                                onChange={(e) => setBatchClientesMap(prev => ({ ...prev, [v.id]: e.target.value }))}
                                placeholder="Ex: 25"
                                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-extrabold text-slate-800 focus:ring-2 focus:ring-amber-500 shadow-3xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[8.5px] font-bold text-slate-400 mb-0.5">Novos Crediários (mês)</label>
                              <input
                                type="number"
                                min="0"
                                value={currentCrediarios}
                                onChange={(e) => setBatchCrediariosMap(prev => ({ ...prev, [v.id]: e.target.value }))}
                                placeholder="Ex: 5"
                                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-amber-500 shadow-3xs"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                {showBatchSuccess ? (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 w-full sm:w-auto justify-center">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>Vendas salvas com sucesso!</span>
                  </div>
                ) : (
                  <span className="text-[10px] font-bold text-slate-400 hidden sm:block">
                    Total lançado: {formatCurrency(vendedores.reduce((acc, v) => {
                      const avF = parseBrazilianCurrency(batchAVistaMap[v.id] || '0');
                      const crF = parseBrazilianCurrency(batchCrediarioMap[v.id] || '0');
                      const avO = parseBrazilianCurrency(batchOnlineAVistaMap[v.id] || '0');
                      const crO = parseBrazilianCurrency(batchOnlineCrediarioMap[v.id] || '0');
                      return acc + avF + crF + avO + crO;
                    }, 0))}
                  </span>
                )}

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setShowBatchDailyModal(false)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleSaveBatchFromList}
                    disabled={isSavingBatch}
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-black text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSavingBatch ? 'Salvando...' : 'Salvar Vendas'}</span>
                  </motion.button>
                </div>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

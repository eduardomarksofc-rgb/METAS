import React from 'react';
import { motion } from 'motion/react';
import { Vendedor, Recebimento, Meta, MetaGeral } from '../types';
import { formatCurrency, formatMonthFull, getDefaultWorkingDays, getWorkingDaysRemaining } from '../utils';
import MetricCard from './MetricCard';
import { 
  TrendingUp, 
  DollarSign, 
  Target, 
  Clock, 
  Award, 
  ArrowUpRight, 
  Flame, 
  User,
  Percent,
  Wallet,
  Coins,
  CreditCard,
  Calendar,
  CheckCircle2,
  MessageSquare
} from 'lucide-react';

interface DashboardOverviewProps {
  vendedores: Vendedor[];
  recebimentos: Recebimento[];
  metas: Meta[];
  metasGerais: MetaGeral[];
  mesSelecionado: string;
  setMesSelecionado: (mes: string) => void;
  onNavigateToTab: (tab: string) => void;
}

export default function DashboardOverview({
  vendedores,
  recebimentos,
  metas,
  metasGerais,
  mesSelecionado,
  setMesSelecionado,
  onNavigateToTab
}: DashboardOverviewProps) {
  
  // Extract all unique months from metas to populate the filter
  const mesesDisponiveis = React.useMemo(() => {
    const meses = new Set<string>();
    metas.forEach(m => meses.add(m.mes));
    // Sort descending
    return Array.from(meses).sort((a, b) => b.localeCompare(a));
  }, [metas]);

  // Set default month if not set
  React.useEffect(() => {
    if (!mesSelecionado && mesesDisponiveis.length > 0) {
      setMesSelecionado(mesesDisponiveis[0]);
    }
  }, [mesesDisponiveis, mesSelecionado, setMesSelecionado]);

  // Calculations for selected month
  const stats = React.useMemo(() => {
    const filteredRecebimentos = recebimentos.filter(r => r.data.startsWith(mesSelecionado));
    const filteredMetas = metas.filter(m => m.mes === mesSelecionado);

    const totalVendas = filteredMetas.reduce((sum, m) => sum + m.valorRealizado, 0);
    const totalRecebido = filteredRecebimentos.reduce((sum, r) => sum + r.valor, 0);
    const totalPendente = Math.max(0, totalVendas - totalRecebido);
    
    const totalMeta = filteredMetas.reduce((sum, m) => sum + m.valorMeta, 0);
    const percentMeta = totalMeta > 0 ? (totalVendas / totalMeta) * 100 : 0;

    return {
      totalVendas,
      totalRecebido,
      totalPendente,
      totalMeta,
      percentMeta
    };
  }, [recebimentos, metas, mesSelecionado]);

  // Calculate salesperson performance list for the selected month (consolidating both registrations)
  const rankingVendedores = React.useMemo(() => {
    const map = new Map<string, {
      vendedor: Vendedor;
      vendasVal: number;
      recebimentosVal: number;
      metaVal: number;
      canals: string[];
    }>();

    vendedores.forEach(v => {
      const key = v.nome.trim();
      const vMetaObj = metas.find(m => m.vendedorId === v.id && m.mes === mesSelecionado);
      const vVendas = vMetaObj ? vMetaObj.valorRealizado : 0;
      const vMeta = vMetaObj ? vMetaObj.valorMeta : 0;
      
      const vRecebimentos = recebimentos
        .filter(r => r.vendedorId === v.id && r.data.startsWith(mesSelecionado))
        .reduce((sum, r) => sum + r.valor, 0);

      if (!map.has(key)) {
        map.set(key, {
          vendedor: v,
          vendasVal: vVendas,
          recebimentosVal: vRecebimentos,
          metaVal: vMeta,
          canals: [v.canal || 'Físico']
        });
      } else {
        const existing = map.get(key)!;
        existing.vendasVal += vVendas;
        existing.recebimentosVal += vRecebimentos;
        existing.metaVal += vMeta;
        if (!existing.canals.includes(v.canal || 'Físico')) {
          existing.canals.push(v.canal || 'Físico');
        }
      }
    });

    return Array.from(map.values()).map(item => {
      const vPercentMeta = item.metaVal > 0 ? (item.vendasVal / item.metaVal) * 100 : 0;
      return {
        vendedor: item.vendedor,
        vendasVal: item.vendasVal,
        recebimentosVal: item.recebimentosVal,
        metaVal: item.metaVal,
        percentMeta: vPercentMeta,
        canals: item.canals
      };
    }).sort((a, b) => b.vendasVal - a.vendasVal); // Sort by highest sales
  }, [vendedores, recebimentos, metas, mesSelecionado]);

  const getWhatsAppLink = () => {
    const currentMG = metasGerais.find(mg => mg.mes === mesSelecionado);
    const diasUteisAtuais = currentMG?.diasUteis || getDefaultWorkingDays(mesSelecionado);
    const diasRestantes = getWorkingDaysRemaining(diasUteisAtuais, mesSelecionado);
    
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
    const vendasMeta = currentMG?.vendasMeta || stats.totalMeta;
    const vendasRealizado = currentMG?.vendasRealizadoOverride !== undefined 
      ? currentMG.vendasRealizadoOverride 
      : stats.totalVendas;
    const lojaFalta = Math.max(0, vendasMeta - vendasRealizado);
    const lojaMetaDiaria = totalDiasRestantes > 0 ? (lojaFalta / totalDiasRestantes) : 0;

    text += `🏢 *LOJA*\n`;
    text += `✅ Vendido: ${formatCurrency(vendasRealizado)}\n`;
    text += `📉 Falta: ${formatCurrency(lojaFalta)}\n`;
    text += `🔥 Meta Diária: ${formatCurrency(lojaMetaDiaria)}\n`;

    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  };

  const topVendedor = rankingVendedores[0]?.vendasVal > 0 ? rankingVendedores[0] : null;

  return (
    <div className="space-y-6">
      {/* Upper header section with month selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Resumo de Desempenho</h2>
          <p className="text-slate-500 text-xs mt-0.5">
            Exibindo dados de <span className="font-semibold text-indigo-600">{formatMonthFull(mesSelecionado)}</span>
          </p>
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label htmlFor="month-select" className="text-xs font-semibold text-slate-500 whitespace-nowrap uppercase tracking-wider">Mês de Referência:</label>
          <select
            id="month-select"
            value={mesSelecionado}
            onChange={(e) => setMesSelecionado(e.target.value)}
            className="w-full sm:w-auto bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden transition-all duration-150 cursor-pointer"
          >
            {mesesDisponiveis.map(m => (
              <option key={m} value={m}>
                {formatMonthFull(m)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Faturamento Realizado"
          value={formatCurrency(stats.totalVendas)}
          icon={TrendingUp}
          iconColor="text-blue-600"
          bgColor="bg-blue-50"
          subtitle="Soma do realizado de faturamento"
        />
        <MetricCard
          title="Faturamento Recebido"
          value={formatCurrency(stats.totalRecebido)}
          icon={DollarSign}
          iconColor="text-emerald-600"
          bgColor="bg-emerald-50"
          subtitle="Total de recebimentos efetivados"
        />
        <MetricCard
          title="A Receber (Em Aberto)"
          value={formatCurrency(stats.totalPendente)}
          icon={Clock}
          iconColor="text-amber-600"
          bgColor="bg-amber-50"
          subtitle="Diferença entre faturamento e recebido"
        />
        <MetricCard
          title="Atingimento das Metas"
          value={`${stats.percentMeta.toFixed(1)}%`}
          icon={Target}
          iconColor="text-indigo-600"
          bgColor="bg-indigo-50"
          subtitle={`Meta total do time: ${formatCurrency(stats.totalMeta)}`}
        />
      </div>

      {/* Destinated Section - Top Salesperson and Quick Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Leaderboard/Ranking of Salespersons */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-800">Ranking de Vendedores</h3>
                <p className="text-slate-400 text-xs">Desempenho individual contra meta estipulada</p>
              </div>
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Award className="w-5 h-5" />
              </span>
            </div>

            <div className="space-y-4">
              {rankingVendedores.map(({ vendedor, vendasVal, recebimentosVal, metaVal, percentMeta, canals }, index) => {
                const isMet = percentMeta >= 100;
                return (
                  <div key={vendedor.id} className="group flex flex-col space-y-1.5 pb-3 border-b border-slate-50 last:border-b-0 last:pb-0">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-400 w-4">{index + 1}º</span>
                        <div className="relative">
                          <div 
                            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-xs"
                            style={{ backgroundColor: vendedor.cor }}
                          >
                            {vendedor.avatar || vendedor.nome.substring(0,2).toUpperCase()}
                          </div>
                          {isMet && (
                            <span className="absolute -top-1 -right-1 bg-amber-400 text-white rounded-full p-0.5 shadow-xs animate-bounce">
                              <Flame className="w-3 h-3 fill-amber-200" />
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-sm font-bold text-slate-800">{vendedor.nome}</h4>
                          </div>
                          <span className="text-xs text-slate-400">Vendedor</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-extrabold text-slate-800 block">
                          {formatCurrency(vendasVal)}
                        </span>
                        <div className="flex items-center gap-1.5 justify-end">
                          <span className="text-[10px] text-slate-400">Meta: {formatCurrency(metaVal)}</span>
                          <span className={`text-xs font-bold ${isMet ? 'text-emerald-600' : 'text-slate-500'}`}>
                            ({percentMeta.toFixed(0)}%)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Meta Progress bar */}
                    <div className="pl-14">
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(percentMeta, 100)}%` }}
                          transition={{ duration: 0.6, ease: 'easeOut' }}
                          className="h-full rounded-full"
                          style={{ 
                            backgroundColor: vendedor.cor,
                            backgroundImage: isMet ? 'linear-gradient(90deg, rgba(255,255,255,0.15) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.15) 50%, rgba(255,255,255,0.15) 75%, transparent 75%, transparent)' : 'none',
                            backgroundSize: '1rem 1rem'
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
          <button 
            onClick={() => onNavigateToTab('vendedores')}
            className="w-full mt-6 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-800 text-xs font-bold rounded-xl border border-slate-100 flex items-center justify-center gap-1 transition-all duration-150 cursor-pointer"
          >
            Alimentar Faturamentos e Metas
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Highlight Card & Insights */}
        <div className="flex flex-col gap-6">
          
          {/* Top Performer Showcase Card */}
          {topVendedor && (
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-slate-900 text-white rounded-2xl p-5 shadow-xs relative overflow-hidden flex flex-col justify-between h-[230px]"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl" />
              
              <div className="flex justify-between items-start">
                <div>
                  <span className="inline-flex items-center gap-1 bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                    Destaque do Mês
                  </span>
                  <h3 className="text-lg font-extrabold mt-3 leading-tight">Melhor Desempenho</h3>
                </div>
                <Flame className="w-6 h-6 text-amber-400 fill-amber-400/20" />
              </div>

              <div className="flex items-center gap-3 my-4">
                <div 
                  className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-extrabold border-2 border-white/20"
                  style={{ backgroundColor: topVendedor.vendedor.cor }}
                >
                  {topVendedor.vendedor.avatar}
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">{topVendedor.vendedor.nome}</h4>
                  <p className="text-xs text-slate-400">Vendedor</p>
                </div>
              </div>

              <div className="flex justify-between items-end border-t border-white/10 pt-3">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-medium">Vendas Realizadas</span>
                  <span className="text-lg font-extrabold text-indigo-300">
                    {formatCurrency(topVendedor.vendasVal)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-lg font-bold">
                    {topVendedor.percentMeta.toFixed(0)}% da Meta
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Quick Informational Box */}
          <div className="bg-slate-50 rounded-2xl border border-slate-100 p-5 flex flex-col justify-between flex-1">
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Fluxo de Faturamento</h4>
              <div className="space-y-3">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-slate-500">Convertido em Caixa</span>
                  <span className="text-slate-700">
                    {((stats.totalRecebido / (stats.totalVendas || 1)) * 100).toFixed(0)}% recebido
                  </span>
                </div>
                
                {/* Horizontal ratio bar */}
                <div className="w-full h-2 bg-slate-200 rounded-full flex overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500" 
                    style={{ width: `${stats.totalVendas > 0 ? (stats.totalRecebido / stats.totalVendas) * 100 : 0}%` }}
                  />
                  <div 
                    className="h-full bg-amber-500" 
                    style={{ width: `${stats.totalVendas > 0 ? (stats.totalPendente / stats.totalVendas) * 100 : 0}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 pt-1">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 block" />
                    <span>Recebido ({formatCurrency(stats.totalRecebido)})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500 block" />
                    <span>Em Aberto ({formatCurrency(stats.totalPendente)})</span>
                  </div>
                </div>
              </div>
            </div>

            {(() => {
              const currentMG = metasGerais.find(mg => mg.mes === mesSelecionado);
              const caixaVal = currentMG?.entradasCaixaRealizado || 0;
              const cartaoVal = currentMG?.recebimentosCartaoRealizado || 0;
              const totalMG = caixaVal + cartaoVal;
              const caixaPct = totalMG > 0 ? (caixaVal / totalMG) * 100 : 0;
              const cartaoPct = totalMG > 0 ? (cartaoVal / totalMG) * 100 : 0;

              if (totalMG === 0) return null;

              return (
                <div className="pt-4 mt-4 border-t border-slate-150 space-y-2">
                  <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-indigo-500" />
                    Entradas (Dinheiro vs Cartão)
                  </h4>
                  
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="flex items-center gap-1 font-semibold text-slate-600">
                      <Coins className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span>Caixa: <strong className="text-slate-800">{formatCurrency(caixaVal)}</strong></span>
                    </div>
                    <div className="flex items-center gap-1 font-semibold text-slate-600">
                      <CreditCard className="w-3 h-3 text-blue-500 shrink-0" />
                      <span>Cartão: <strong className="text-slate-800">{formatCurrency(cartaoVal)}</strong></span>
                    </div>
                  </div>

                  <div className="w-full h-1.5 bg-slate-200/50 rounded-full flex overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${caixaPct}%` }} />
                    <div className="h-full bg-blue-500" style={{ width: `${cartaoPct}%` }} />
                  </div>
                </div>
              );
            })()}

            {/* Card Meta Diária e Ritmo Comercial */}
            {(() => {
              const currentMG = metasGerais.find(mg => mg.mes === mesSelecionado);
              const diasUteisAtuais = currentMG?.diasUteis || getDefaultWorkingDays(mesSelecionado);
              const diasRestantes = getWorkingDaysRemaining(diasUteisAtuais, mesSelecionado);
              
              const vendasMeta = currentMG?.vendasMeta || stats.totalMeta;
              const vendasRealizado = currentMG?.vendasRealizadoOverride !== undefined 
                ? currentMG.vendasRealizadoOverride 
                : stats.totalVendas;
                
              const valorFaltante = Math.max(0, vendasMeta - vendasRealizado);
              const metaDiariaNecessaria = diasRestantes.length > 0 ? (valorFaltante / diasRestantes.length) : 0;
              const metaDiariaOriginal = vendasMeta / (diasUteisAtuais.length || 1);
              
              return (
                <div className="pt-4 mt-4 border-t border-slate-150 space-y-3 text-xs">
                  <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                    Meta Diária e Ritmo Comercial
                  </h4>
                  
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-[9px] text-slate-400 block uppercase font-bold">Dias Restantes</span>
                      <strong className="text-slate-800">{diasRestantes.length} / {diasUteisAtuais.length} dias</strong>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 block uppercase font-bold">Meta Diária Ideal</span>
                      <strong className="text-slate-800">{formatCurrency(metaDiariaOriginal)}</strong>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-400 block uppercase font-bold">Projeção Diária Restante</span>
                    {valorFaltante > 0 ? (
                      diasRestantes.length > 0 ? (
                        <div className="flex items-baseline gap-1 bg-indigo-50/50 border border-indigo-100/50 p-2.5 rounded-xl">
                          <strong className="text-sm font-black text-indigo-700">{formatCurrency(metaDiariaNecessaria)}</strong>
                          <span className="text-[9px] text-indigo-500 font-bold">/ dia útil</span>
                        </div>
                      ) : (
                        <div className="p-2 rounded-xl bg-amber-50 border border-amber-100 text-amber-800 text-[10px] leading-relaxed font-bold">
                          Faltam {formatCurrency(valorFaltante)} e não há dias úteis restantes.
                        </div>
                      )
                    ) : (
                      <div className="flex items-center gap-1 bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl text-emerald-700 font-bold text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>Meta Batida! 🎉</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <a
                      href={getWhatsAppLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs py-2.5 px-3 rounded-xl shadow-xs hover:shadow-md transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer border border-transparent"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      Enviar no WhatsApp do Grupo
                    </a>
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 pt-4 border-t border-slate-200/60 text-xs text-slate-500 flex flex-col gap-2">
              <p className="leading-relaxed">
                Alimente o progresso de vendas acumulado dos vendedores a qualquer momento. Você pode somar novos valores ou redefinir os totais e metas de forma autônoma.
              </p>
              <div className="flex gap-2 mt-1">
                <button 
                  onClick={() => onNavigateToTab('vendedores')}
                  className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                >
                  + Alimentar Vendas
                </button>
                <button 
                  onClick={() => onNavigateToTab('gerente-mais')}
                  className="px-3 py-2 bg-indigo-50/50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                >
                  + Controle de Entradas
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

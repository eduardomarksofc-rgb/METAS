import { Vendedor, Venda, Recebimento, Meta, MetaGeral } from '../types';

export const INITIAL_VENDEDORES: Vendedor[] = [
  // Ana Silva
  { id: 'v1', nome: 'Ana Silva', email: 'ana.silva@empresa.com', cargo: 'Consultora Sênior (Físico)', cor: '#3b82f6', avatar: 'AS', canal: 'Físico' },
  { id: 'v1_online', nome: 'Ana Silva', email: 'ana.silva.online@empresa.com', cargo: 'Consultora Sênior (Online)', cor: '#06b6d4', avatar: 'AS', canal: 'Online', vendedorPrincipalId: 'v1' },
  
  // Carlos Souza
  { id: 'v2', nome: 'Carlos Souza', email: 'carlos.souza@empresa.com', cargo: 'Consultor Pleno (Físico)', cor: '#10b981', avatar: 'CS', canal: 'Físico' },
  { id: 'v2_online', nome: 'Carlos Souza', email: 'carlos.souza.online@empresa.com', cargo: 'Consultor Pleno (Online)', cor: '#14b8a6', avatar: 'CS', canal: 'Online', vendedorPrincipalId: 'v2' },
  
  // Beatriz Santos
  { id: 'v3', nome: 'Beatriz Santos', email: 'beatriz.santos@empresa.com', cargo: 'Consultora Pleno (Físico)', cor: '#f59e0b', avatar: 'BS', canal: 'Físico' },
  { id: 'v3_online', nome: 'Beatriz Santos', email: 'beatriz.online@empresa.com', cargo: 'Consultora Pleno (Online)', cor: '#8b5cf6', avatar: 'BS', canal: 'Online', vendedorPrincipalId: 'v3' },
  
  // Diego Oliveira
  { id: 'v4', nome: 'Diego Oliveira', email: 'diego.oliveira@empresa.com', cargo: 'Consultor Júnior (Físico)', cor: '#ec4899', avatar: 'DO', canal: 'Físico' },
  { id: 'v4_online', nome: 'Diego Oliveira', email: 'diego.online@empresa.com', cargo: 'Consultor Júnior (Online)', cor: '#ef4444', avatar: 'DO', canal: 'Online', vendedorPrincipalId: 'v4' }
];

export const INITIAL_METAS: Meta[] = [
  // Ana Silva (Físico)
  { id: 'm1_3', vendedorId: 'v1', mes: '2026-07', valorMeta: 18000, valorRealizado: 18000, valorAVista: 9000, valorCrediario: 9000 }, // Perfect 50/50 balance

  // Ana Silva (Online)
  { id: 'm1_o_3', vendedorId: 'v1_online', mes: '2026-07', valorMeta: 17000, valorRealizado: 15000, valorAVista: 10500, valorCrediario: 4500 }, // 70/30 imbalance

  // Carlos Souza (Físico)
  { id: 'm2_3', vendedorId: 'v2', mes: '2026-07', valorMeta: 18000, valorRealizado: 14000, valorAVista: 7200, valorCrediario: 6800 }, // Close to 50/50

  // Carlos Souza (Online)
  { id: 'm2_o_3', vendedorId: 'v2_online', mes: '2026-07', valorMeta: 10000, valorRealizado: 8000, valorAVista: 5500, valorCrediario: 2500 }, // 68/31 imbalance

  // Beatriz Santos (Físico)
  { id: 'm3_3', vendedorId: 'v3', mes: '2026-07', valorMeta: 15000, valorRealizado: 16000, valorAVista: 8000, valorCrediario: 8000 }, // Perfect 50/50 balance

  // Beatriz Santos (Online)
  { id: 'm3_o_3', vendedorId: 'v3_online', mes: '2026-07', valorMeta: 10000, valorRealizado: 10000, valorAVista: 5000, valorCrediario: 5000 }, // Perfect 50/50 balance

  // Diego Oliveira (Físico)
  { id: 'm4_3', vendedorId: 'v4', mes: '2026-07', valorMeta: 12000, valorRealizado: 5000, valorAVista: 1000, valorCrediario: 4000 }, // highly imbalanced (20/80)

  // Diego Oliveira (Online)
  { id: 'm4_o_3', vendedorId: 'v4_online', mes: '2026-07', valorMeta: 6000, valorRealizado: 4000, valorAVista: 3000, valorCrediario: 1000 } // 75/25
];

export const INITIAL_VENDAS: Venda[] = [];

export const INITIAL_RECEBIMENTOS: Recebimento[] = [
  // Ana Silva
  { id: 'rc1_5', vendedorId: 'v1', data: '2026-07-02', valor: 9000, descricao: 'Faturamento Loja Física', formaPagamento: 'Cartão' },
  { id: 'rc1_online_2', vendedorId: 'v1_online', data: '2026-07-04', valor: 4500, descricao: 'WhatsApp On', formaPagamento: 'Pix' },

  // Carlos Souza
  { id: 'rc2_5', vendedorId: 'v2', data: '2026-07-01', valor: 7000, descricao: 'Crediário Quitad', formaPagamento: 'Cartão' },

  // Beatriz Santos
  { id: 'rc3_5', vendedorId: 'v3', data: '2026-07-02', valor: 8000, descricao: 'Vendas Loja Principal', formaPagamento: 'Pix' },
  { id: 'rc3_6', vendedorId: 'v3_online', data: '2026-07-05', valor: 5000, descricao: 'Pedidos WhatsApp Centro', formaPagamento: 'Pix' }
];

export const INITIAL_METAS_GERAIS: MetaGeral[] = [
  {
    id: 'mg3',
    mes: '2026-07',
    vendasMeta: 100000,
    duplicatasMeta: 50000,
    recebimentosMeta: 85000,
    entradasCaixaRealizado: 32000,
    recebimentosCartaoRealizado: 45000
  }
];


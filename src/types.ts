export interface Vendedor {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  cor: string; // Tailwind class color like 'bg-indigo-500' or hex '#4f46e5'
  avatar?: string;
  canal: 'Físico' | 'Online';
  vendedorPrincipalId?: string; // Links a physical and online registration for consolidated view
  telefone?: string; // Optional WhatsApp phone number
}

export interface Venda {
  id: string;
  vendedorId: string;
  data: string; // YYYY-MM-DD
  valor: number;
  cliente: string;
  descricao: string;
  status: 'pago' | 'pendente';
}

export interface Recebimento {
  id: string;
  vendedorId: string;
  data: string; // YYYY-MM-DD
  valor: number;
  valorAVista?: number;
  valorCrediario?: number;
  descricao: string;
  formaPagamento: 'Pix' | 'Boleto' | 'Cartão' | 'Dinheiro' | 'Outro';
}

export interface Meta {
  id: string;
  vendedorId: string;
  mes: string; // YYYY-MM
  valorMeta: number;
  valorRealizado: number;
  valorAVista: number; // Cash / immediate payment
  valorCrediario: number; // Store credit / installment
  clientesAtendidos?: number; // Total clients served in the month
  metaTicketMedio?: number; // Target average ticket value (default 150)
  novosCrediarios?: number; // Total new credit account openings in the month
}

export interface MetaGeral {
  id: string;
  mes: string; // YYYY-MM
  vendasMeta: number;
  vendasRealizadoOverride?: number; // Optional override, otherwise auto-sums from salespeople
  duplicatasMeta: number;
  duplicatasRealizadoOverride?: number; // Optional override, otherwise auto-sums from salespeople's crediario
  recebimentosMeta: number;
  recebimentosRealizadoOverride?: number; // Optional override, otherwise auto-sums from recebimentos
  entradasCaixaRealizado?: number; // Manual entry for cash entries
  recebimentosCartaoRealizado?: number; // Manual entry for card receipts
  diasUteis?: string[]; // Array of YYYY-MM-DD strings representing working days
  isEncerrado?: boolean; // True when manager closes/locks the month
}



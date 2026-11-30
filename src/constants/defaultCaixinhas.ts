import type { Caixinha } from '../types';

export const DEFAULT_CAIXINHAS: Caixinha[] = [
  { id: 'regalitos', name: 'Regalitos', limit: 500, color: '#ec4899' },
  { id: 'mercado', name: 'Mercado', limit: 1000, color: '#10b981' },
  { id: 'casa', name: 'Casa', limit: 2310, color: '#3b82f6' },
  { id: 'extras', name: 'Extras', limit: 200, color: '#f59e0b' },
  { id: 'farmacia', name: 'Farmácia', limit: 200, color: '#ef4444' },
  { id: 'carro', name: 'Carro', limit: 835, color: '#6366f1' },
  { id: 'terapia-clau', name: 'Terapia Clau', limit: 400, color: '#8b5cf6' },
  { id: 'terapia-matheus', name: 'Terapia Matheus', limit: 400, color: '#06b6d4' },
  { id: 'gatos', name: 'Gatos', limit: 390, color: '#f97316' },
];

export const PALETTE_COLORS = [
  '#10b981',
  '#3b82f6',
  '#ec4899',
  '#f59e0b',
  '#ef4444',
  '#6366f1',
  '#8b5cf6',
  '#06b6d4',
  '#f97316',
  '#14b8a6',
  '#84cc16',
  '#64748b',
];

export const SAMPLE_MERCADO_CSV = `Data,Iniciador,Método,Descrição,Valor,Tipo
29/11/2026,Cláu,Pix,baos (4 bandejas),"-R$\u00A0112,00",Saída
29/11/2026,Cláu,Noh,Saldo movido,"-R$\u00A0112,00",Saída
29/11/2026,Cláu,Pix,Fulô + água + terra ,"-R$\u00A053,02",Saída
29/11/2026,Cláu,Noh,Saldo movido,"-R$\u00A030,28",Saída
29/11/2026,Cláu,Pix,compras comidas orientais,"-R$\u00A0304,50",Saída
29/11/2026,Cláu,Noh,Saldo movido,"-R$\u00A0236,64",Saída
28/11/2026,Matheus,Pix,tempo,"-R$\u00A0134,20",Saída
27/11/2026,Cláu,Pix,morangos,"-R$\u00A040,00",Saída
25/11/2026,Matheus,Noh,Saldo adicionado,"R$\u00A061,00",Entrada
25/11/2026,Matheus,Pix,superserra,"-R$\u00A041,64",Saída
24/11/2026,Matheus,Noh,Saldo adicionado,"R$\u00A052,00",Entrada
24/11/2026,Matheus,Pix,superserra,"-R$\u00A0182,53",Saída
17/11/2026,Cláu,Pix,doces de leites fulô ,"-R$\u00A0151,00",Saída
17/11/2026,Cláu,Pix,Tofu,"-R$\u00A018,30",Saída
10/11/2026,Cláu,Pix,ovos + leite,"-R$\u00A020,98",Saída
07/11/2026,Matheus,Pix,superserra,"-R$\u00A079,53",Saída
07/11/2026,Cláu,Pix,CLAUDIA SUE ONO SHIMADA,"-R$\u00A0128,22",Saída
02/11/2026,Matheus,Noh,Saldo movido,"-R$\u00A01.000,00",Saída`;

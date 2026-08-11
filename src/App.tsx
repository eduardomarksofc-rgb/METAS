import React, { useState, useEffect, useMemo } from 'react';
import { Vendedor, Recebimento, Meta, MetaGeral } from './types';
import { 
  INITIAL_VENDEDORES, 
  INITIAL_RECEBIMENTOS, 
  INITIAL_METAS,
  INITIAL_METAS_GERAIS
} from './data/mockData';
import DashboardOverview from './components/DashboardOverview';
import SellersList from './components/SellersList';
import GerenteMais from './components/GerenteMais';
import { 
  LayoutDashboard, 
  Users, 
  DollarSign, 
  RotateCcw,
  Target,
  Shield,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { getDefaultWorkingDays } from './utils';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  writeBatch,
  getDocs
} from 'firebase/firestore';

function cleanData<T>(obj: T): any {
  return JSON.parse(JSON.stringify(obj, (key, value) => value === undefined ? null : value));
}

function getCurrentMonthString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export default function App() {
  // --- STATE ---
  const [vendedores, setVendedores] = useState<Vendedor[]>([]);
  const [recebimentos, setRecebimentos] = useState<Recebimento[]>([]);
  const [metas, setMetas] = useState<Meta[]>([]);
  const [metasGerais, setMetasGerais] = useState<MetaGeral[]>([]);
  
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [mesSelecionado, setMesSelecionado] = useState<string>(() => getCurrentMonthString());
  const [isDataLoaded, setIsDataLoaded] = useState(false);

  // --- PWA INSTALL STATE & HANDLING ---
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to install: ${outcome}`);
    setDeferredPrompt(null);
    setShowInstallBtn(false);
  };

  // --- AUTO SCROLL TO TOP ON TAB SWITCH (APP BEHAVIOR) ---
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  // --- REAL-TIME FIRESTORE SYNC ---
  useEffect(() => {
    let unsubVendedores = () => {};
    let unsubRecebimentos = () => {};
    let unsubMetas = () => {};
    let unsubMetasGerais = () => {};

    let loadedVendedores = false;
    let loadedRecebimentos = false;
    let loadedMetas = false;
    let loadedMetasGerais = false;

    let sellersBuffer: Vendedor[] = [];

    const checkAndSeed = async () => {
      // If we are fully loaded and the database has absolutely 0 sellers
      if (loadedVendedores && loadedRecebimentos && loadedMetas && loadedMetasGerais && sellersBuffer.length === 0) {
        console.log("Database is empty. Seeding initial data...");
        try {
          const batch = writeBatch(db);
          
          INITIAL_VENDEDORES.forEach(v => {
            const docRef = doc(db, 'vendedores', v.id);
            batch.set(docRef, cleanData(v));
          });

          INITIAL_RECEBIMENTOS.forEach(r => {
            const docRef = doc(db, 'recebimentos', r.id);
            batch.set(docRef, cleanData(r));
          });

          INITIAL_METAS.forEach(m => {
            const docRef = doc(db, 'metas', m.id);
            batch.set(docRef, cleanData(m));
          });

          INITIAL_METAS_GERAIS.forEach(mg => {
            const docRef = doc(db, 'metasGerais', mg.id);
            batch.set(docRef, cleanData(mg));
          });

          await batch.commit();
          console.log("Seeding complete!");
        } catch (err) {
          console.error("Error seeding data:", err);
        }
      }
    };

    unsubVendedores = onSnapshot(collection(db, 'vendedores'), (snapshot) => {
      const list: Vendedor[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as Vendedor);
      });
      setVendedores(list);
      sellersBuffer = list;
      loadedVendedores = true;
      
      if (loadedVendedores && loadedRecebimentos && loadedMetas && loadedMetasGerais) {
        setIsDataLoaded(true);
        checkAndSeed();
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'vendedores');
    });

    unsubRecebimentos = onSnapshot(collection(db, 'recebimentos'), (snapshot) => {
      const list: Recebimento[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as Recebimento);
      });
      list.sort((a, b) => b.data.localeCompare(a.data));
      setRecebimentos(list);
      loadedRecebimentos = true;
      
      if (loadedVendedores && loadedRecebimentos && loadedMetas && loadedMetasGerais) {
        setIsDataLoaded(true);
        checkAndSeed();
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'recebimentos');
    });

    unsubMetas = onSnapshot(collection(db, 'metas'), (snapshot) => {
      const list: Meta[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as Meta);
      });
      setMetas(list);
      loadedMetas = true;
      
      if (loadedVendedores && loadedRecebimentos && loadedMetas && loadedMetasGerais) {
        setIsDataLoaded(true);
        checkAndSeed();
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'metas');
    });

    unsubMetasGerais = onSnapshot(collection(db, 'metasGerais'), (snapshot) => {
      const list: MetaGeral[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as MetaGeral);
      });
      setMetasGerais(list);
      loadedMetasGerais = true;
      
      if (loadedVendedores && loadedRecebimentos && loadedMetas && loadedMetasGerais) {
        setIsDataLoaded(true);
        checkAndSeed();
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'metasGerais');
    });

    return () => {
      unsubVendedores();
      unsubRecebimentos();
      unsubMetas();
      unsubMetasGerais();
    };
  }, []);

  // --- AUTOMATIC CLEANUP FOR OLD MONTHS (MAY & JUNE) & ORPHANED SELLER RECORDS ---
  useEffect(() => {
    if (!isDataLoaded) return;
    
    const cleanupDatabase = async () => {
      const batch = writeBatch(db);
      let needsCommit = false;
      const sellerIds = new Set(vendedores.map(v => v.id));
      
      // Delete metas for May/June or orphaned sellers
      metas.forEach(m => {
        if (m.mes === '2026-05' || m.mes === '2026-06') {
          batch.delete(doc(db, 'metas', m.id));
          needsCommit = true;
        } else if (!sellerIds.has(m.vendedorId)) {
          batch.delete(doc(db, 'metas', m.id));
          needsCommit = true;
        }
      });
      
      // Delete recebimentos for May/June or orphaned sellers
      recebimentos.forEach(r => {
        if (r.data.startsWith('2026-05') || r.data.startsWith('2026-06')) {
          batch.delete(doc(db, 'recebimentos', r.id));
          needsCommit = true;
        } else if (!sellerIds.has(r.vendedorId)) {
          batch.delete(doc(db, 'recebimentos', r.id));
          needsCommit = true;
        }
      });
      
      // Delete metasGerais for May/June
      metasGerais.forEach(mg => {
        if (mg.mes === '2026-05' || mg.mes === '2026-06') {
          batch.delete(doc(db, 'metasGerais', mg.id));
          needsCommit = true;
        }
      });
      
      if (needsCommit) {
        console.log("Cleaning up database (old months / orphaned seller records)...");
        try {
          await batch.commit();
          console.log("Cleanup complete!");
        } catch (err) {
          console.error("Error running cleanup batch:", err);
        }
      }
    };
    
    cleanupDatabase();
  }, [isDataLoaded, metas, recebimentos, metasGerais, vendedores]);

  // --- AUTOMATIC NEW MONTH INITIALIZATION & SELECTION ---
  useEffect(() => {
    if (!isDataLoaded || vendedores.length === 0) return;

    const currentMonth = getCurrentMonthString();
    
    // Check if the current month exists in metasGerais and has salesman metas
    const hasMg = metasGerais.some(mg => mg.mes === currentMonth);
    const hasSalesmanMetas = metas.some(m => m.mes === currentMonth);

    if (!hasMg || !hasSalesmanMetas) {
      console.log(`Novo mês iniciado (${currentMonth}). Inicializando mês no Firestore...`);
      handleAddMonth(currentMonth, false);
    }
  }, [isDataLoaded, metasGerais, metas, vendedores]);

  // --- TRANSACTIONAL HANDLERS ---

  // Sellers
  const handleAddVendedor = async (v: Omit<Vendedor, 'id'>) => {
    const newId = `vendedor_${Date.now()}`;
    const newV: Vendedor = { ...v, id: newId };
    try {
      await setDoc(doc(db, 'vendedores', newId), cleanData(newV));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `vendedores/${newId}`);
    }
  };

  const handleEditVendedor = async (v: Vendedor) => {
    try {
      await setDoc(doc(db, 'vendedores', v.id), cleanData(v));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `vendedores/${v.id}`);
    }
  };

  const handleDeleteVendedor = async (idOrIds: string | string[]) => {
    const idsToDelete = Array.isArray(idOrIds) ? idOrIds : [idOrIds];
    try {
      const batch = writeBatch(db);
      idsToDelete.forEach(id => {
        batch.delete(doc(db, 'vendedores', id));

        // Delete associated metas
        const sellerMetas = metas.filter(m => m.vendedorId === id);
        sellerMetas.forEach(m => {
          batch.delete(doc(db, 'metas', m.id));
        });

        // Delete associated recebimentos
        const sellerRecebimentos = recebimentos.filter(r => r.vendedorId === id);
        sellerRecebimentos.forEach(r => {
          batch.delete(doc(db, 'recebimentos', r.id));
        });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'vendedores');
    }
  };

  // Goals & Realized Progress (Metas)
  const handleSetMeta = async (
    vendedorId: string, 
    mes: string, 
    valorMeta: number, 
    valorRealizado: number, 
    valorAVista: number, 
    valorCrediario: number,
    clientesAtendidos?: number,
    metaTicketMedio?: number,
    novosCrediarios?: number
  ) => {
    const existing = metas.find(m => m.vendedorId === vendedorId && m.mes === mes);
    const metaId = existing ? existing.id : `meta_${Date.now()}`;
    const newMeta: Meta = {
      id: metaId,
      vendedorId,
      mes,
      valorMeta,
      valorRealizado,
      valorAVista,
      valorCrediario,
      clientesAtendidos: clientesAtendidos !== undefined ? clientesAtendidos : existing?.clientesAtendidos,
      metaTicketMedio: metaTicketMedio !== undefined ? metaTicketMedio : (existing?.metaTicketMedio || 150),
      novosCrediarios: novosCrediarios !== undefined ? novosCrediarios : existing?.novosCrediarios
    };
    try {
      await setDoc(doc(db, 'metas', metaId), cleanData(newMeta));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `metas/${metaId}`);
    }
  };

  // General Goals Manager (Metas Gerais)
  const handleSetMetaGeral = async (mg: Omit<MetaGeral, 'id'>) => {
    const existing = metasGerais.find(item => item.mes === mg.mes);
    const mgId = existing ? existing.id : `mg_${Date.now()}`;
    const newMg: MetaGeral = {
      ...mg,
      id: mgId
    };
    try {
      await setDoc(doc(db, 'metasGerais', mgId), cleanData(newMg));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `metasGerais/${mgId}`);
    }
  };

  // Receipts (Recebimentos)
  const handleAddRecebimento = async (r: Omit<Recebimento, 'id'>) => {
    const recId = `rec_${Date.now()}`;
    const newRec: Recebimento = { ...r, id: recId };
    try {
      await setDoc(doc(db, 'recebimentos', recId), cleanData(newRec));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `recebimentos/${recId}`);
    }
  };

  const handleEditRecebimento = async (r: Recebimento) => {
    try {
      await setDoc(doc(db, 'recebimentos', r.id), cleanData(r));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `recebimentos/${r.id}`);
    }
  };

  const handleDeleteRecebimento = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'recebimentos', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `recebimentos/${id}`);
    }
  };

  // Batch Save Daily Sales per Date (Fechamento do Dia)
  const handleSaveBatchDailySales = async (
    dataStr: string, 
    salesMap: Record<string, number | { 
      valorTotal: number; 
      valorAVista: number; 
      valorCrediario: number; 
      clientesAtendidos?: number; 
      novosCrediarios?: number; 
    }>
  ) => {
    const mesStr = dataStr.substring(0, 7);
    try {
      const batch = writeBatch(db);

      for (const [vendedorId, entryVal] of Object.entries(salesMap)) {
        const valorTotal = typeof entryVal === 'number' ? entryVal : entryVal.valorTotal;
        const valorAVista = typeof entryVal === 'number' ? entryVal : entryVal.valorAVista;
        const valorCrediario = typeof entryVal === 'number' ? 0 : entryVal.valorCrediario;
        const clientesAtendidos = typeof entryVal === 'number' ? undefined : entryVal.clientesAtendidos;
        const novosCrediarios = typeof entryVal === 'number' ? undefined : entryVal.novosCrediarios;

        // Find existing receipt for this seller and exact date
        const existing = recebimentos.find(r => r.vendedorId === vendedorId && r.data === dataStr);
        
        const oldAVista = existing?.valorAVista !== undefined 
          ? existing.valorAVista 
          : (existing ? existing.valor : 0);
        const oldCrediario = existing?.valorCrediario !== undefined 
          ? existing.valorCrediario 
          : 0;
        const oldTotal = existing ? existing.valor : 0;

        const diffAVista = valorAVista - oldAVista;
        const diffCrediario = valorCrediario - oldCrediario;
        const diffTotal = valorTotal - oldTotal;

        // 1. Update or delete receipt for this date
        if (valorTotal > 0) {
          if (existing) {
            batch.set(doc(db, 'recebimentos', existing.id), cleanData({
              ...existing,
              valor: valorTotal,
              valorAVista,
              valorCrediario,
              descricao: `Venda Diária (${dataStr.split('-').reverse().join('/')})`
            }));
          } else {
            const newId = `rec_${vendedorId}_${dataStr.replace(/-/g, '')}_${Date.now()}`;
            const newRec: Recebimento = {
              id: newId,
              vendedorId,
              data: dataStr,
              valor: valorTotal,
              valorAVista,
              valorCrediario,
              descricao: `Venda Diária (${dataStr.split('-').reverse().join('/')})`,
              formaPagamento: 'Pix'
            };
            batch.set(doc(db, 'recebimentos', newId), cleanData(newRec));
          }
        } else if (existing) {
          batch.delete(doc(db, 'recebimentos', existing.id));
        }

        // 2. Update monthly totals in metas using DIFFERENTIAL math (preserves all previous days)
        const metaObj = metas.find(m => m.vendedorId === vendedorId && m.mes === mesStr);

        if (metaObj) {
          const newAV = Math.max(0, (metaObj.valorAVista || 0) + diffAVista);
          const newCr = Math.max(0, (metaObj.valorCrediario || 0) + diffCrediario);
          const newRealized = Math.max(0, (metaObj.valorRealizado || 0) + diffTotal);

          batch.set(doc(db, 'metas', metaObj.id), cleanData({
            ...metaObj,
            valorAVista: newAV,
            valorCrediario: newCr,
            valorRealizado: newRealized,
            clientesAtendidos: clientesAtendidos !== undefined ? clientesAtendidos : metaObj.clientesAtendidos,
            novosCrediarios: novosCrediarios !== undefined ? novosCrediarios : metaObj.novosCrediarios
          }));
        } else {
          const metaId = `meta_${vendedorId}_${mesStr.replace('-', '')}`;
          batch.set(doc(db, 'metas', metaId), cleanData({
            id: metaId,
            vendedorId,
            mes: mesStr,
            valorMeta: 20000,
            valorRealizado: valorTotal,
            valorAVista,
            valorCrediario,
            clientesAtendidos,
            novosCrediarios
          }));
        }
      }

      await batch.commit();
    } catch (err) {
      console.error("Error saving batch daily sales:", err);
      handleFirestoreError(err, OperationType.WRITE, 'recebimentos/batch');
      throw err;
    }
  };

  const handleAddMonth = async (mes: string, isManual = true) => {
    const hasMg = metasGerais.some(mg => mg.mes === mes);
    const hasMetas = metas.some(m => m.mes === mes);

    if (isManual && hasMg && hasMetas) {
      alert('Este mês já existe no sistema.');
      return;
    }

    try {
      const batch = writeBatch(db);
      let hasChanges = false;

      if (!hasMg) {
        const mgId = `mg_${Date.now()}`;
        const defaultMg: MetaGeral = {
          id: mgId,
          mes,
          vendasMeta: 100000,
          duplicatasMeta: 50000,
          recebimentosMeta: 80000,
          diasUteis: getDefaultWorkingDays(mes),
          entradasCaixaRealizado: 0,
          recebimentosCartaoRealizado: 0
        };
        batch.set(doc(db, 'metasGerais', mgId), cleanData(defaultMg));
        hasChanges = true;
      }

      vendedores.forEach(v => {
        const metaExists = metas.some(m => m.vendedorId === v.id && m.mes === mes);
        if (!metaExists) {
          const metaId = `meta_${v.id}_${mes.replace('-', '')}`;
          const newMeta: Meta = {
            id: metaId,
            vendedorId: v.id,
            mes,
            valorMeta: 20000,
            valorRealizado: 0,
            valorAVista: 0,
            valorCrediario: 0
          };
          batch.set(doc(db, 'metas', metaId), cleanData(newMeta));
          hasChanges = true;
        }
      });

      if (hasChanges) {
        await batch.commit();
      }

      setMesSelecionado(mes);
    } catch (err) {
      console.error("Error creating new month:", err);
      if (isManual) {
        alert('Erro ao criar novo mês comercial.');
      }
    }
  };

  // Database Reset
  const handleResetData = async () => {
    if (confirm('Atenção: Isso redefinirá TODOS os dados comerciais ONLINE no Firestore para a demonstração original. Isso apagará vendedores cadastrados por você. Deseja continuar?')) {
      setIsDataLoaded(false);
      try {
        const batch = writeBatch(db);

        const vendSnap = await getDocs(collection(db, 'vendedores'));
        vendSnap.forEach(d => batch.delete(d.ref));

        const recSnap = await getDocs(collection(db, 'recebimentos'));
        recSnap.forEach(d => batch.delete(d.ref));

        const metasSnap = await getDocs(collection(db, 'metas'));
        metasSnap.forEach(d => batch.delete(d.ref));

        const mgSnap = await getDocs(collection(db, 'metasGerais'));
        mgSnap.forEach(d => batch.delete(d.ref));

        INITIAL_VENDEDORES.forEach(v => {
          const docRef = doc(db, 'vendedores', v.id);
          batch.set(docRef, cleanData(v));
        });

        INITIAL_RECEBIMENTOS.forEach(r => {
          const docRef = doc(db, 'recebimentos', r.id);
          batch.set(docRef, cleanData(r));
        });

        INITIAL_METAS.forEach(m => {
          const docRef = doc(db, 'metas', m.id);
          batch.set(docRef, cleanData(m));
        });

        INITIAL_METAS_GERAIS.forEach(mg => {
          const docRef = doc(db, 'metasGerais', mg.id);
          batch.set(docRef, cleanData(mg));
        });

        await batch.commit();
        setMesSelecionado(getCurrentMonthString());
        setActiveTab('dashboard');
        alert('Banco de dados online redefinido com sucesso!');
      } catch (err) {
        console.error("Error resetting Firestore database:", err);
        alert('Erro ao redefinir banco de dados online.');
      } finally {
        setIsDataLoaded(true);
      }
    }
  };

  // Check if current month is locked/closed by manager
  const isMonthClosed = useMemo(() => {
    const mg = metasGerais.find(item => item.mes === mesSelecionado);
    return !!mg?.isEncerrado;
  }, [metasGerais, mesSelecionado]);

  // Render components according to active tab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardOverview
            vendedores={vendedores}
            recebimentos={recebimentos}
            metas={metas}
            metasGerais={metasGerais}
            mesSelecionado={mesSelecionado}
            setMesSelecionado={setMesSelecionado}
            onNavigateToTab={setActiveTab}
            onAddMonth={handleAddMonth}
            isMonthClosed={isMonthClosed}
          />
        );
      case 'vendedores':
        return (
          <SellersList
            vendedores={vendedores}
            metas={metas}
            recebimentos={recebimentos}
            onAddVendedor={handleAddVendedor}
            onEditVendedor={handleEditVendedor}
            onDeleteVendedor={handleDeleteVendedor}
            onSetMeta={handleSetMeta}
            onSaveBatchDailySales={handleSaveBatchDailySales}
            onAddRecebimento={handleAddRecebimento}
            mesSelecionado={mesSelecionado}
            isMonthClosed={isMonthClosed}
          />
        );
      case 'gerente-mais':
        return (
          <GerenteMais
            vendedores={vendedores}
            recebimentos={recebimentos}
            metas={metas}
            metasGerais={metasGerais}
            onSetMetaGeral={handleSetMetaGeral}
            onAddRecebimento={handleAddRecebimento}
            onEditRecebimento={handleEditRecebimento}
            onDeleteRecebimento={handleDeleteRecebimento}
            onSaveBatchDailySales={handleSaveBatchDailySales}
            mesSelecionado={mesSelecionado}
            setMesSelecionado={setMesSelecionado}
            isMonthClosed={isMonthClosed}
          />
        );
      default:
        return null;
    }
  };

  if (!isDataLoaded) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex flex-col items-center justify-center p-6 relative overflow-hidden">
        {/* Apple style ambient blurred circle in background */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-cyan-500/5 blur-[120px] pointer-events-none" />
        
        <div className="text-center space-y-6 relative z-10 max-w-sm">
          {/* iOS 26 dynamic dual concentric ring loading indicator */}
          <div className="relative w-16 h-16 mx-auto">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="absolute inset-0 rounded-full border-4 border-indigo-600/10 border-t-indigo-600"
            />
            <motion.div 
              animate={{ rotate: -360 }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
              className="absolute inset-2 rounded-full border-4 border-cyan-500/10 border-t-cyan-500"
            />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-slate-800 tracking-tight font-display">Sincronizando Banco de Dados</h2>
            <p className="text-[10px] text-slate-400 font-extrabold tracking-wider uppercase">Carregando faturamentos e metas em tempo real</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/95 text-slate-800 font-sans flex flex-col justify-between pb-28 md:pb-6 relative selection:bg-indigo-100 selection:text-indigo-900">
      {/* Apple style ambient background gradient glow */}
      <div className="fixed top-0 left-1/4 w-[50vw] h-[40vh] rounded-full bg-indigo-500/[0.02] blur-[150px] pointer-events-none z-0" />
      <div className="fixed bottom-0 right-1/4 w-[50vw] h-[40vh] rounded-full bg-cyan-500/[0.02] blur-[150px] pointer-events-none z-0" />
      
      {/* Top Navigation Shell (Desktop) */}
      <header className="hidden lg:block bg-white/80 backdrop-blur-xl border-b border-slate-200/80 shadow-xs sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-600/15">
                <Target className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <span className="text-sm font-black text-slate-900 tracking-tight block font-display leading-none">MetaVendas</span>
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-0.5 block">Gestão Comercial</span>
              </div>
            </div>

            {showInstallBtn && (
              <button
                onClick={handleInstallClick}
                className="hidden md:flex items-center gap-1.5 bg-indigo-50 border border-indigo-150 hover:bg-indigo-100/70 text-indigo-700 font-extrabold text-[11px] px-3 py-1.5 rounded-xl cursor-pointer shadow-2xs transition-all active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Instalar App</span>
              </button>
            )}
          </div>

          {/* Desktop Tab Buttons with Sliding Indicator */}
          <nav className="flex items-center gap-1.5 bg-slate-100/60 p-1 rounded-2xl border border-slate-200/40 relative">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`relative px-5 py-2 rounded-xl text-xs font-bold transition-colors duration-200 flex items-center gap-2 cursor-pointer z-10 ${activeTab === 'dashboard' ? 'text-slate-950 font-extrabold' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {activeTab === 'dashboard' && (
                <motion.div
                  layoutId="activeTabPill"
                  className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-200/20 z-0"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <LayoutDashboard className="w-4 h-4 relative z-10" />
              <span className="relative z-10">Painel Geral</span>
            </button>
            <button
              onClick={() => setActiveTab('vendedores')}
              className={`relative px-5 py-2 rounded-xl text-xs font-bold transition-colors duration-200 flex items-center gap-2 cursor-pointer z-10 ${activeTab === 'vendedores' ? 'text-slate-950 font-extrabold' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {activeTab === 'vendedores' && (
                <motion.div
                  layoutId="activeTabPill"
                  className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-200/20 z-0"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <Users className="w-4 h-4 relative z-10" />
              <span className="relative z-10">Colaboradores</span>
            </button>
            <button
              onClick={() => setActiveTab('gerente-mais')}
              className={`relative px-5 py-2 rounded-xl text-xs font-black transition-colors duration-200 flex items-center gap-2 cursor-pointer z-10 ${activeTab === 'gerente-mais' ? 'text-white' : 'text-indigo-600 hover:text-indigo-800'}`}
            >
              {activeTab === 'gerente-mais' && (
                <motion.div
                  layoutId="activeTabPill"
                  className="absolute inset-0 bg-indigo-600 rounded-xl shadow-sm z-0"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <Shield className="w-4 h-4 relative z-10" />
              <span className="relative z-10">Gerente +</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Container Stage */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 z-10">
        <AnimatePresence>
          {showInstallBtn && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-gradient-to-r from-indigo-950 to-slate-900 text-white rounded-3xl shadow-lg border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center gap-3 relative z-10">
                <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-300 shrink-0">
                  <Download className="w-5 h-5 animate-bounce" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-indigo-300">Instalar MetaVendas</h4>
                  <p className="text-xs text-slate-300 font-medium">Instale no seu celular ou computador para abrir em tela cheia e acompanhar tudo offline.</p>
                </div>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 relative z-10 justify-end">
                <button
                  onClick={() => setShowInstallBtn(false)}
                  className="px-3 py-2 text-xs font-extrabold text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Dispensar
                </button>
                <button
                  onClick={handleInstallClick}
                  className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-xl shadow-md hover:shadow-lg hover:shadow-indigo-500/25 transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer border border-transparent"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Instalar</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            {renderTabContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation for Mobile Devices (iOS 26 Floating Glass Bar) */}
      <div className="lg:hidden fixed bottom-6 inset-x-4 z-40 max-w-sm mx-auto">
        <nav className="bg-white/95 backdrop-blur-xl border border-slate-300 rounded-2xl p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.12)] flex justify-between items-center relative overflow-hidden">
          
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center flex-1 py-2 rounded-xl transition-all relative z-10 cursor-pointer ${activeTab === 'dashboard' ? 'text-indigo-600' : 'text-slate-400'}`}
          >
            {activeTab === 'dashboard' && (
              <motion.div
                layoutId="activeMobileTabPill"
                className="absolute inset-x-1.5 inset-y-1 bg-slate-50 rounded-xl border border-slate-100 z-0"
                transition={{ type: "spring", stiffness: 350, damping: 28 }}
              />
            )}
            <LayoutDashboard className="w-5.5 h-5.5 relative z-10" />
            <span className="text-[9px] font-extrabold mt-0.5 relative z-10 uppercase tracking-wider">Painel</span>
          </button>

          <button
            onClick={() => setActiveTab('vendedores')}
            className={`flex flex-col items-center justify-center flex-1 py-2 rounded-xl transition-all relative z-10 cursor-pointer ${activeTab === 'vendedores' ? 'text-indigo-600' : 'text-slate-400'}`}
          >
            {activeTab === 'vendedores' && (
              <motion.div
                layoutId="activeMobileTabPill"
                className="absolute inset-x-1.5 inset-y-1 bg-slate-50 rounded-xl border border-slate-100 z-0"
                transition={{ type: "spring", stiffness: 350, damping: 28 }}
              />
            )}
            <Users className="w-5.5 h-5.5 relative z-10" />
            <span className="text-[9px] font-extrabold mt-0.5 relative z-10 uppercase tracking-wider">Colaboradores</span>
          </button>

          <button
            onClick={() => setActiveTab('gerente-mais')}
            className={`flex flex-col items-center justify-center flex-1 py-2 rounded-xl transition-all relative z-10 cursor-pointer ${activeTab === 'gerente-mais' ? 'text-indigo-600' : 'text-slate-400'}`}
          >
            {activeTab === 'gerente-mais' && (
              <motion.div
                layoutId="activeMobileTabPill"
                className="absolute inset-x-1.5 inset-y-1 bg-indigo-50/50 rounded-xl border border-indigo-100/30 z-0"
                transition={{ type: "spring", stiffness: 350, damping: 28 }}
              />
            )}
            <Shield className="w-5.5 h-5.5 relative z-10 text-indigo-600" />
            <span className="text-[9px] font-black mt-0.5 relative z-10 uppercase tracking-wider text-indigo-600">Gerente</span>
          </button>
          
        </nav>
      </div>

    </div>
  );
}

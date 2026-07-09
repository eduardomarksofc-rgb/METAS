import React, { useState, useEffect } from 'react';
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
  Shield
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

export default function App() {
  // --- STATE ---
  const [vendedores, setVendedores] = useState<Vendedor[]>([]);
  const [recebimentos, setRecebimentos] = useState<Recebimento[]>([]);
  const [metas, setMetas] = useState<Meta[]>([]);
  const [metasGerais, setMetasGerais] = useState<MetaGeral[]>([]);
  
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [mesSelecionado, setMesSelecionado] = useState<string>('2026-07');
  const [isDataLoaded, setIsDataLoaded] = useState(false);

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

  // --- AUTOMATIC CLEANUP FOR OLD MONTHS (MAY & JUNE) ---
  useEffect(() => {
    if (!isDataLoaded) return;
    
    const cleanupOldMonths = async () => {
      const batch = writeBatch(db);
      let needsCommit = false;
      
      // Delete metas for May/June
      metas.forEach(m => {
        if (m.mes === '2026-05' || m.mes === '2026-06') {
          batch.delete(doc(db, 'metas', m.id));
          needsCommit = true;
        }
      });
      
      // Delete recebimentos for May/June
      recebimentos.forEach(r => {
        if (r.data.startsWith('2026-05') || r.data.startsWith('2026-06')) {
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
        console.log("Cleaning up old months (2026-05 and 2026-06) from database...");
        try {
          await batch.commit();
          console.log("Cleanup complete!");
        } catch (err) {
          console.error("Error running cleanup batch:", err);
        }
      }
    };
    
    cleanupOldMonths();
  }, [isDataLoaded, metas, recebimentos, metasGerais]);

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
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'vendedores');
    }
  };

  // Goals & Realized Progress (Metas)
  const handleSetMeta = async (vendedorId: string, mes: string, valorMeta: number, valorRealizado: number, valorAVista: number, valorCrediario: number) => {
    const existing = metas.find(m => m.vendedorId === vendedorId && m.mes === mes);
    const metaId = existing ? existing.id : `meta_${Date.now()}`;
    const newMeta: Meta = {
      id: metaId,
      vendedorId,
      mes,
      valorMeta,
      valorRealizado,
      valorAVista,
      valorCrediario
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

  const handleAddMonth = async (mes: string) => {
    // Check if the month already exists
    const monthExists = metasGerais.some(mg => mg.mes === mes) || metas.some(m => m.mes === mes);
    if (monthExists) {
      alert('Este mês já existe no sistema.');
      return;
    }

    try {
      // Create new MetaGeral for the month with standard defaults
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
      await setDoc(doc(db, 'metasGerais', mgId), cleanData(defaultMg));

      // Create empty/default Meta targets for each salesman
      const batch = writeBatch(db);
      vendedores.forEach(v => {
        const metaId = `meta_${v.id}_${mes.replace('-', '')}`;
        const newMeta: Meta = {
          id: metaId,
          vendedorId: v.id,
          mes,
          valorMeta: 20000, // Default 20k target
          valorRealizado: 0,
          valorAVista: 0,
          valorCrediario: 0
        };
        batch.set(doc(db, 'metas', metaId), cleanData(newMeta));
      });
      await batch.commit();

      setMesSelecionado(mes);
    } catch (err) {
      console.error("Error creating new month:", err);
      alert('Erro ao criar novo mês comercial.');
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
        setMesSelecionado('2026-07');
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
          />
        );
      case 'vendedores':
        return (
          <SellersList
            vendedores={vendedores}
            metas={metas}
            onAddVendedor={handleAddVendedor}
            onEditVendedor={handleEditVendedor}
            onDeleteVendedor={handleDeleteVendedor}
            onSetMeta={handleSetMeta}
            mesSelecionado={mesSelecionado}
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
            mesSelecionado={mesSelecionado}
            setMesSelecionado={setMesSelecionado}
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
    <div className="min-h-screen bg-slate-50/60 text-slate-800 font-sans flex flex-col justify-between pb-28 md:pb-6 relative selection:bg-indigo-100 selection:text-indigo-900">
      {/* Apple style ambient background gradient glow */}
      <div className="fixed top-0 left-1/4 w-[50vw] h-[40vh] rounded-full bg-indigo-500/[0.02] blur-[150px] pointer-events-none z-0" />
      <div className="fixed bottom-0 right-1/4 w-[50vw] h-[40vh] rounded-full bg-cyan-500/[0.02] blur-[150px] pointer-events-none z-0" />
      
      {/* Top Navigation Shell (Desktop) */}
      <header className="hidden lg:block bg-white/70 backdrop-blur-xl border-b border-slate-100 shadow-3xs sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-600/15">
              <Target className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <span className="text-sm font-black text-slate-900 tracking-tight block font-display leading-none">MetaVendas</span>
              <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-0.5 block">Gestão Comercial</span>
            </div>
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
        <nav className="bg-white/80 backdrop-blur-xl border border-slate-200/50 rounded-2xl p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.06)] flex justify-between items-center relative overflow-hidden">
          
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

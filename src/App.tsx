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
import MonthlyComparison from './components/MonthlyComparison';
import GerenteMais from './components/GerenteMais';
import { 
  LayoutDashboard, 
  Users, 
  DollarSign, 
  BarChart3, 
  RotateCcw,
  Target,
  Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { db, handleFirestoreError, OperationType } from './lib/firebase';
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
      case 'graficos':
        return (
          <MonthlyComparison
            vendedores={vendedores}
            recebimentos={recebimentos}
            metas={metas}
            metasGerais={metasGerais}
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
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <h2 className="text-lg font-black text-slate-800 tracking-tight">Conectando ao banco de dados online...</h2>
          <p className="text-xs text-slate-400 font-semibold tracking-wide uppercase">Sincronizando faturamentos e metas em tempo real</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col justify-between pb-24 md:pb-6">
      
      {/* Top Navigation Shell */}
      <header className="bg-white border-b border-slate-100 shadow-3xs sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo / Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/10">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-black text-slate-800 tracking-tight flex items-center gap-1">
                Vendas & Metas
                <span className="inline-flex items-center bg-indigo-50 border border-indigo-100 text-[9px] font-extrabold text-indigo-700 px-1.5 py-0.5 rounded-sm">
                  PRO
                </span>
                <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-100 text-[9px] font-extrabold text-emerald-700 px-1.5 py-0.5 rounded-md ml-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Salvo Online
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">Gestão Visual Comercial</p>
            </div>
          </div>

          {/* Desktop Tab Buttons */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1.5 rounded-xl border border-slate-200/50">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${activeTab === 'dashboard' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Painel Geral
            </button>
            <button
              onClick={() => setActiveTab('graficos')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${activeTab === 'graficos' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <BarChart3 className="w-4 h-4" />
              Gráficos Comparativos
            </button>
            <button
              onClick={() => setActiveTab('vendedores')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${activeTab === 'vendedores' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <Users className="w-4 h-4" />
              Colaboradores
            </button>
            <button
              onClick={() => setActiveTab('gerente-mais')}
              className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${activeTab === 'gerente-mais' ? 'bg-indigo-600 text-white shadow-sm' : 'text-indigo-600 hover:text-indigo-800 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100/50'}`}
            >
              <Shield className="w-4 h-4 shrink-0" />
              Gerente +
            </button>
          </nav>

          {/* Quick Controls: factory reset */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleResetData}
              title="Redefinir Banco de Dados de Demonstração"
              className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold border border-transparent hover:border-indigo-100"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Dados Demo</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Container Stage */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderTabContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation for Mobile Devices */}
      <div className="lg:hidden fixed bottom-4 inset-x-4 z-40">
        <nav className="bg-slate-900/95 backdrop-blur-md border border-white/10 rounded-2xl p-2 shadow-2xl flex justify-between items-center max-w-md mx-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition-colors cursor-pointer ${activeTab === 'dashboard' ? 'text-indigo-400' : 'text-slate-400'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[9px] font-bold mt-0.5">Painel</span>
          </button>
          <button
            onClick={() => setActiveTab('graficos')}
            className={`flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition-colors cursor-pointer ${activeTab === 'graficos' ? 'text-indigo-400' : 'text-slate-400'}`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[9px] font-bold mt-0.5">Gráficos</span>
          </button>
          <button
            onClick={() => setActiveTab('vendedores')}
            className={`flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition-colors cursor-pointer ${activeTab === 'vendedores' ? 'text-indigo-400' : 'text-slate-400'}`}
          >
            <Users className="w-5 h-5" />
            <span className="text-[9px] font-bold mt-0.5">Colaboradores</span>
          </button>
          <button
            onClick={() => setActiveTab('gerente-mais')}
            className={`flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition-colors cursor-pointer ${activeTab === 'gerente-mais' ? 'text-indigo-400' : 'text-slate-400'}`}
          >
            <Shield className="w-5 h-5" />
            <span className="text-[9px] font-bold mt-0.5">Gerente</span>
          </button>
        </nav>
      </div>

    </div>
  );
}

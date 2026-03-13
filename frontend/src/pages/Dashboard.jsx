import { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { LayoutDashboard, CheckCircle, Clock, ListTodo, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const { user, logout } = useContext(AuthContext);
  const [metrics, setMetrics] = useState({
    total: 0,
    pending: 0,
    completed: 0,
    late: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMetrics() {
      try {
        const response = await api.get('/dashboard/metrics');
        setMetrics(response.data);
      } catch (error) {
        console.error('Erro ao buscar métricas', error);
      } finally {
        setLoading(false);
      }
    }
    fetchMetrics();
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600">
                <LayoutDashboard size={20} />
              </div>
              <span className="font-bold text-xl tracking-tight text-slate-800">Pró-Educador</span>
            </div>
            <div className="flex items-center gap-6">
              <span className="text-sm font-medium text-slate-600 hidden sm:block">Olá, {user?.name}</span>
              <button 
                onClick={logout}
                className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-danger-600 transition-colors"
              >
                <LogOut size={18} />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Visão Geral</h1>
            <p className="text-slate-500 mt-1">Acompanhe seu progresso e gerencie seu dia.</p>
          </div>
          <Link 
            to="/tasks" 
            className="inline-flex items-center justify-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-slate-800 transition-all active:scale-95 shadow-sm"
          >
            <ListTodo size={18} />
            Minhas Tarefas
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-32 animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-1/2 mb-4"></div>
                <div className="h-8 bg-slate-200 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        ) : (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {/* Total Tasks Card */}
            <motion.div variants={itemVariants} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group hover:border-blue-200 transition-colors">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-300 pointer-events-none">
                <ListTodo size={64} />
              </div>
              <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Total de Tarefas</p>
              <h3 className="text-3xl font-bold text-slate-900">{metrics.total}</h3>
            </motion.div>

            {/* Pending Tasks Card */}
            <motion.div variants={itemVariants} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group hover:border-warning-200 transition-colors">
              <div className="flex items-center gap-3 mb-1">
                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Pendentes</p>
              </div>
              <h3 className="text-3xl font-bold text-warning-600">{metrics.pending}</h3>
              <div className="absolute top-0 right-0 w-2 h-full bg-warning-500 opacity-20"></div>
            </motion.div>

            {/* Completed Tasks Card */}
            <motion.div variants={itemVariants} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group hover:border-primary-200 transition-colors">
              <div className="flex items-center gap-3 mb-1">
                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Concluídas</p>
              </div>
              <h3 className="text-3xl font-bold text-primary-600">{metrics.completed}</h3>
              <div className="absolute top-0 right-0 w-2 h-full bg-primary-500 opacity-20"></div>
              <div className="absolute bottom-4 right-4 text-primary-500 opacity-20 group-hover:opacity-100 transition-opacity">
                <CheckCircle size={24} />
              </div>
            </motion.div>

            {/* Late Tasks Card */}
            <motion.div variants={itemVariants} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group hover:border-danger-200 transition-colors">
              <div className="flex items-center gap-3 mb-1">
                <p className="text-sm font-semibold text-danger-600 uppercase tracking-wider">Atrasadas</p>
              </div>
              <h3 className="text-3xl font-bold text-danger-600">{metrics.late}</h3>
              <div className="absolute top-0 right-0 w-2 h-full bg-danger-500 opacity-20"></div>
              <div className="absolute bottom-4 right-4 text-danger-500 opacity-20 group-hover:opacity-100 transition-opacity animate-pulse">
                <Clock size={24} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </main>
    </div>
  );
}

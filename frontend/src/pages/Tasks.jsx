import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Plus, Trash2, CheckCircle2, Circle, ArrowLeft, Tag, Calendar, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, isPast, isToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import clsx from 'clsx';

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  
  // New task form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('baixa');
  const [category, setCategory] = useState('geral');
  const [tags, setTags] = useState('');

  const fetchTasks = async () => {
    try {
      const response = await api.get('/tasks');
      setTasks(response.data);
    } catch (error) {
      console.error('Erro ao buscar tarefas:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', {
        title,
        description,
        due_date: dueDate,
        priority,
        category,
        tags
      });
      setIsCreating(false);
      setTitle('');
      setDescription('');
      setDueDate('');
      setPriority('baixa');
      setCategory('geral');
      setTags('');
      fetchTasks();
    } catch (error) {
      console.error('Erro ao criar tarefa:', error);
    }
  };

  const toggleTaskStatus = async (task) => {
    try {
      const newStatus = task.status === 'pendente' ? 'concluída' : 'pendente';
      await api.put(`/tasks/${task.id}`, { status: newStatus });
      
      // Optmistic update
      setTasks(tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      fetchTasks();
    }
  };

  const deleteTask = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      setTasks(tasks.filter(t => t.id !== id));
    } catch (error) {
      console.error('Erro ao deletar tarefa:', error);
    }
  };

  const getPriorityColor = (p) => {
    switch(p) {
      case 'urgente': return 'text-danger-600 bg-danger-50 ring-danger-500/20';
      case 'média': return 'text-warning-600 bg-warning-50 ring-warning-500/20';
      case 'baixa': return 'text-primary-600 bg-primary-50 ring-primary-500/20';
      default: return 'text-slate-600 bg-slate-50 ring-slate-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-slate-400 hover:text-slate-600 transition-colors p-2 -ml-2 rounded-lg hover:bg-slate-50">
              <ArrowLeft size={20} />
            </Link>
            <h1 className="text-xl font-bold text-slate-900">Minhas Tarefas</h1>
          </div>
          <button 
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-all active:scale-95"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">Nova Tarefa</span>
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        
        {/* Create Task Form */}
        <AnimatePresence>
          {isCreating && (
            <motion.div 
              initial={{ height: 0, opacity: 0, overflow: 'hidden' }}
              animate={{ height: 'auto', opacity: 1, overflow: 'visible' }}
              exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
              className="mb-8"
            >
              <form onSubmit={handleCreateTask} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                <div>
                  <input 
                    type="text" 
                    placeholder="O que precisa ser feito?" 
                    className="w-full text-lg font-medium bg-transparent border-0 border-b border-transparent hover:border-slate-200 focus:border-primary-500 focus:ring-0 px-0 pb-2 transition-colors placeholder:text-slate-400"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Descrição (Opcional)</label>
                    <textarea 
                      className="w-full rounded-lg border-slate-200 text-sm focus:border-primary-500 focus:ring-primary-500 resize-none h-24"
                      placeholder="Detalhes adicionais..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Vencimento</label>
                        <input 
                          type="date" 
                          className="w-full rounded-lg border-slate-200 text-sm focus:border-primary-500 focus:ring-primary-500"
                          value={dueDate}
                          onChange={(e) => setDueDate(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Prioridade</label>
                        <select 
                          className="w-full rounded-lg border-slate-200 text-sm focus:border-primary-500 focus:ring-primary-500"
                          value={priority}
                          onChange={(e) => setPriority(e.target.value)}
                        >
                          <option value="baixa">Baixa</option>
                          <option value="média">Média</option>
                          <option value="urgente">Urgente</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Categoria</label>
                        <select 
                          className="w-full rounded-lg border-slate-200 text-sm focus:border-primary-500 focus:ring-primary-500"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                        >
                          <option value="geral">Geral</option>
                          <option value="trabalho">Trabalho</option>
                          <option value="estudos">Estudos</option>
                          <option value="casa">Casa</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 block">Tags</label>
                        <input 
                          type="text" 
                          className="w-full rounded-lg border-slate-200 text-sm focus:border-primary-500 focus:ring-primary-500"
                          placeholder="Ex: projeto, cliente..."
                          value={tags}
                          onChange={(e) => setTags(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                  <button 
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="bg-primary-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors active:scale-95 shadow-sm"
                  >
                    Salvar Tarefa
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Task List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200 animate-pulse"></div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="text-center py-20">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-4">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-lg font-medium text-slate-900">Tudo em dia!</h3>
            <p className="text-slate-500 mt-1">Nenhuma tarefa encontrada. Crie uma para começar.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {tasks.map(task => {
                const isCompleted = task.status === 'concluída';
                const isLate = task.due_date && !isCompleted && isPast(new Date(task.due_date)) && !isToday(new Date(task.due_date));
                const taskTags = task.tags ? task.tags.split(',').map(t => t.trim()).filter(Boolean) : [];

                return (
                  <motion.div 
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className={clsx(
                      "group bg-white rounded-2xl border shadow-sm p-4 sm:p-5 flex gap-4 transition-all hover:shadow-md",
                      isCompleted ? "border-slate-200 opacity-60" : "border-slate-200",
                      isLate && !isCompleted && "border-danger-200 bg-danger-50/30"
                    )}
                  >
                    <button 
                      onClick={() => toggleTaskStatus(task)}
                      className="mt-1 flex-shrink-0 text-slate-400 hover:text-primary-600 transition-colors focus:outline-none"
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={24} className="text-primary-600" />
                      ) : (
                        <Circle size={24} />
                      )}
                    </button>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h3 className={clsx(
                            "text-base font-semibold text-slate-900 transition-all",
                            isCompleted && "line-through text-slate-500"
                          )}>
                            {task.title}
                          </h3>
                          {task.description && (
                            <p className={clsx(
                              "text-sm mt-1 line-clamp-2",
                              isCompleted ? "text-slate-400" : "text-slate-600"
                            )}>{task.description}</p>
                          )}
                        </div>
                        <button 
                          onClick={() => deleteTask(task.id)}
                          className="opacity-0 group-hover:opacity-100 flex-shrink-0 text-slate-400 hover:text-danger-600 transition-all p-2 -mr-2 rounded-lg hover:bg-danger-50"
                          title="Excluir"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {/* Priority Badge */}
                        <span className={clsx(
                          "inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ring-1 ring-inset",
                          getPriorityColor(task.priority),
                          isCompleted && "opacity-50"
                        )}>
                          {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                        </span>

                        {/* Category Badge */}
                        <span className={clsx(
                          "inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600",
                          isCompleted && "opacity-50"
                        )}>
                          {task.category}
                        </span>

                        {/* Date Info */}
                        {task.due_date && (
                          <div className={clsx(
                            "flex items-center gap-1.5 text-xs font-medium",
                            isLate && !isCompleted ? "text-danger-600" : "text-slate-500",
                            isCompleted && "opacity-50"
                          )}>
                            {isLate && !isCompleted ? <AlertCircle size={14} /> : <Calendar size={14} />}
                            {format(new Date(task.due_date), "dd 'de' MMM", { locale: ptBR })}
                          </div>
                        )}

                        {/* Tags */}
                        {taskTags.length > 0 && (
                          <div className={clsx(
                            "flex items-center gap-1.5 ml-2",
                            isCompleted && "opacity-50"
                          )}>
                            <Tag size={12} className="text-slate-400" />
                            {taskTags.map((t, idx) => (
                              <span key={idx} className="text-xs text-slate-500">
                                #{t}{idx < taskTags.length - 1 ? ',' : ''}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}

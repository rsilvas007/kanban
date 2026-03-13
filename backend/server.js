const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const getDbConnection = require('./db.js');

const app = express();
app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret_for_local_dev_only';

// Mauth middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Token não fornecido.' });
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Token inválido.' });
    req.user = user;
    next();
  });
};

// Start Server
async function startServer() {
  const db = await getDbConnection();

  // AUTH ROUTES
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password } = req.body;
      if (!name || !email || !password) return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });

      const hash = await bcrypt.hash(password, 10);
      const result = await db.run(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        [name, email, hash]
      );
      
      const token = jwt.sign({ id: result.lastID, name }, JWT_SECRET, { expiresIn: '7d' });
      res.status(201).json({ token, user: { id: result.lastID, name, email } });
    } catch (error) {
      if (error.message.includes('UNIQUE constraint failed')) {
        return res.status(409).json({ error: 'Email já cadastrado.' });
      }
      res.status(500).json({ error: 'Erro ao registrar usuário.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
      
      if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });
      
      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) return res.status(401).json({ error: 'Senha incorreta.' });
      
      const token = jwt.sign({ id: user.id, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    } catch (error) {
      res.status(500).json({ error: 'Erro ao fazer login.' });
    }
  });

  // TASK ROUTES
  app.get('/api/tasks', authenticateToken, async (req, res) => {
    try {
      const tasks = await db.all('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar tarefas.' });
    }
  });

  app.post('/api/tasks', authenticateToken, async (req, res) => {
    try {
      const { title, description, due_date, priority, category, tags } = req.body;
      if (!title) return res.status(400).json({ error: 'Título é obrigatório.' });
      
      const result = await db.run(
        `INSERT INTO tasks (user_id, title, description, due_date, priority, category, tags) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, title, description || '', due_date || null, priority || 'baixa', category || 'geral', tags || '']
      );
      const newTask = await db.get('SELECT * FROM tasks WHERE id = ?', [result.lastID]);
      res.status(201).json(newTask);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao criar tarefa.' });
    }
  });

  app.put('/api/tasks/:id', authenticateToken, async (req, res) => {
    try {
      const { title, description, due_date, priority, category, status, tags } = req.body;
      
      const task = await db.get('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
      if (!task) return res.status(404).json({ error: 'Tarefa não encontrada.' });

      await db.run(
        `UPDATE tasks 
         SET title = ?, description = ?, due_date = ?, priority = ?, category = ?, status = ?, tags = ?
         WHERE id = ? AND user_id = ?`,
        [
          title || task.title, 
          description !== undefined ? description : task.description, 
          due_date !== undefined ? due_date : task.due_date, 
          priority || task.priority, 
          category || task.category, 
          status || task.status, 
          tags !== undefined ? tags : task.tags,
          req.params.id, 
          req.user.id
        ]
      );
      
      const updatedTask = await db.get('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
      res.json(updatedTask);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao atualizar tarefa.' });
    }
  });

  app.delete('/api/tasks/:id', authenticateToken, async (req, res) => {
    try {
      const task = await db.get('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
      if (!task) return res.status(404).json({ error: 'Tarefa não encontrada.' });

      await db.run('DELETE FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
      res.json({ message: 'Tarefa excluída com sucesso.' });
    } catch (error) {
      res.status(500).json({ error: 'Erro ao excluir tarefa.' });
    }
  });

  // DASHBOARD METRICS
  app.get('/api/dashboard/metrics', authenticateToken, async (req, res) => {
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      
      const total = await db.get('SELECT COUNT(*) as count FROM tasks WHERE user_id = ?', [req.user.id]);
      const pending = await db.get('SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = ?', [req.user.id, 'pendente']);
      
      // We don't have completed_at so we will just return completed task count. Or we can say "completed" instead of "completed today".
      const completed = await db.get(
        `SELECT COUNT(*) as count FROM tasks 
         WHERE user_id = ? AND status = ?`, 
         [req.user.id, 'concluída']
      );
      
      const late = await db.get(
        `SELECT COUNT(*) as count FROM tasks 
         WHERE user_id = ? AND status = ? AND due_date < ? AND due_date IS NOT NULL AND due_date != ''`, 
         [req.user.id, 'pendente', today]
      );

      res.json({
        total: total.count,
        pending: pending.count,
        completed: completed.count,
        late: late.count
      });
    } catch (error) {
      res.status(500).json({ error: 'Erro ao carregar métricas.' });
    }
  });

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
  });
}

startServer().catch(console.error);

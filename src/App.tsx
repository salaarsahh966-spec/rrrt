import { useState, useEffect } from 'react';
import { 
  Plus, 
  Minus, 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  LogOut, 
  PlusCircle, 
  X,
  Calendar,
  Tag,
  FileText,
  Search,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  auth, 
  db, 
  signInWithGoogle, 
  logout, 
  syncUserProfile, 
  UserProfile, 
  Transaction 
} from './lib/firebase';
import { 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp, 
  Timestamp 
} from 'firebase/firestore';

// --- Types ---
type Tab = 'dashboard' | 'transactions' | 'reports';

// --- Hardcoded Categories ---
const CATEGORIES = {
  income: ['Salary', 'Business', 'Investment', 'Gift', 'Other'],
  expense: ['Food', 'Rent', 'Transport', 'Healthcare', 'Entertainment', 'Shopping', 'Utilities', 'Taxes', 'Other']
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const syncedProfile = await syncUserProfile(currentUser);
        setProfile(syncedProfile);
        
        // Setup Firestore listener for transactions
        const q = query(
          collection(db, 'transactions'),
          where('userId', '==', currentUser.uid),
          orderBy('date', 'desc')
        );
        
        const txUnsubscribe = onSnapshot(q, (snapshot) => {
          const docs = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as Transaction[];
          setTransactions(docs);
        });

        return () => txUnsubscribe();
      } else {
        setProfile(null);
        setTransactions([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: profile?.currency || 'PKR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-2 border-zinc-300 border-t-zinc-800 rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] flex flex-col items-center justify-center p-6 text-zinc-900 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white p-10 rounded-[32px] shadow-sm border border-zinc-100 flex flex-col items-center"
        >
          <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mb-8">
            <Wallet className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-medium tracking-tight mb-2">Vitra Accounting</h1>
          <p className="text-zinc-500 text-center mb-10 leading-relaxed font-light">
            Manage your personal and business finances with a minimal, professional interface.
          </p>
          <button
            id="google-login-btn"
            onClick={signInWithGoogle}
            className="w-full bg-zinc-900 text-white py-4 rounded-2xl font-medium flex items-center justify-center gap-3 hover:bg-zinc-800 transition-colors"
          >
            Sign in with Google
          </button>
        </motion.div>
      </div>
    );
  }

  const totals = transactions.reduce((acc, tx) => {
    if (tx.type === 'income') acc.income += tx.amount;
    else acc.expense += tx.amount;
    return acc;
  }, { income: 0, expense: 0 });

  const balance = totals.income - totals.expense;

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-zinc-900 font-sans pb-24 md:pb-6">
      {/* Header */}
      <header className="max-w-5xl mx-auto px-6 py-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center shadow-lg">
            <Wallet className="text-white w-5 h-5" />
          </div>
          <h2 className="text-xl font-medium tracking-tight hidden sm:block">Vitra</h2>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs text-zinc-400 font-medium uppercase tracking-widest">{profile?.displayName}</p>
          </div>
          <button 
            id="logout-btn"
            onClick={logout}
            className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 space-y-10">
        
        {/* Balance Card */}
        <section id="balance-section">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[40px] p-10 shadow-sm border border-zinc-100 flex flex-col md:flex-row md:items-center justify-between gap-8"
          >
            <div>
              <p className="text-zinc-400 text-sm font-medium uppercase tracking-widest mb-2">Total Balance</p>
              <h3 className="text-5xl font-light tracking-tighter leading-none">{formatCurrency(balance)}</h3>
            </div>
            
            <div className="flex gap-8">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-emerald-500">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Income</span>
                </div>
                <p className="text-2xl font-light">{formatCurrency(totals.income)}</p>
              </div>
              <div className="w-px h-full bg-zinc-100" />
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-rose-500">
                  <TrendingDown className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Expenses</span>
                </div>
                <p className="text-2xl font-light">{formatCurrency(totals.expense)}</p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Dashboard Tabs & Actions */}
        <div className="flex items-center justify-between">
          <div className="flex bg-zinc-200/50 p-1 rounded-2xl">
            <TabButton 
              label="Dashboard" 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')} 
            />
            <TabButton 
              label="Transactions" 
              active={activeTab === 'transactions'} 
              onClick={() => setActiveTab('transactions')} 
            />
          </div>
          
          <button 
            id="add-transaction-trigger"
            onClick={() => setIsAddOpen(true)}
            className="bg-zinc-900 text-white px-6 py-3 rounded-2xl font-medium flex items-center gap-2 hover:bg-zinc-800 shadow-xl shadow-zinc-900/10 transition-all hover:scale-105 active:scale-95"
          >
            <Plus className="w-5 h-5" />
            <span>Add Entry</span>
          </button>
        </div>

        {/* Dynamic Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' ? (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <RecentList 
                  title="Last 5 Incomes" 
                  transactions={transactions.filter(t => t.type === 'income').slice(0, 5)} 
                  formatCurrency={formatCurrency}
                />
                <RecentList 
                  title="Last 5 Expenses" 
                  transactions={transactions.filter(t => t.type === 'expense').slice(0, 5)} 
                  formatCurrency={formatCurrency}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="transactions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-white rounded-[32px] p-6 shadow-sm border border-zinc-100"
            >
              <TransactionTable transactions={transactions} formatCurrency={formatCurrency} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Add Transaction Modal */}
      <AnimatePresence>
        {isAddOpen && (
          <AddModal 
            onClose={() => setIsAddOpen(false)} 
            userId={user.uid} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function TabButton({ label, active, onClick }: { label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`px-6 py-2 rounded-xl text-sm font-medium transition-all ${
        active 
          ? 'bg-white text-zinc-900 shadow-sm' 
          : 'text-zinc-500 hover:text-zinc-700'
      }`}
    >
      {label}
    </button>
  );
}

function RecentList({ title, transactions, formatCurrency }: { title: string, transactions: Transaction[], formatCurrency: (a: number) => string }) {
  return (
    <div className="bg-white rounded-[32px] p-8 shadow-sm border border-zinc-100 space-y-6">
      <h4 className="text-zinc-400 text-xs font-bold uppercase tracking-widest">{title}</h4>
      <div className="space-y-4">
        {transactions.length === 0 ? (
          <p className="text-zinc-400 text-sm font-light italic">No records yet.</p>
        ) : (
          transactions.map(tx => (
            <div key={tx.id} className="flex items-center justify-between group">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  tx.type === 'income' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                }`}>
                  {tx.type === 'income' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                </div>
                <div>
                  <p className="font-medium text-sm">{tx.description || tx.category}</p>
                  <p className="text-zinc-400 text-xs">{tx.date.toDate().toLocaleDateString()}</p>
                </div>
              </div>
              <p className={`font-mono text-sm ${tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function TransactionTable({ transactions, formatCurrency }: { transactions: Transaction[], formatCurrency: (a: number) => string }) {
  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (confirm("Delete this transaction?")) {
      await deleteDoc(doc(db, 'transactions', id));
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead className="text-left">
          <tr className="border-bottom border-zinc-100">
            <th className="pb-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">Date</th>
            <th className="pb-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">Description</th>
            <th className="pb-4 text-xs font-bold text-zinc-400 uppercase tracking-widest">Category</th>
            <th className="pb-4 text-xs font-bold text-zinc-400 uppercase tracking-widest text-right">Amount</th>
            <th className="pb-4 text-xs font-bold text-zinc-400 uppercase tracking-widest text-center">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-50">
          {transactions.map((tx) => (
            <tr key={tx.id} className="hover:bg-zinc-50 transition-colors group">
              <td className="py-4 text-sm text-zinc-500 whitespace-nowrap">{tx.date.toDate().toLocaleDateString()}</td>
              <td className="py-4 text-sm font-medium">{tx.description || '-'}</td>
              <td className="py-4 text-sm">
                <span className="px-3 py-1 bg-zinc-100 rounded-full text-zinc-600 text-xs font-medium">
                  {tx.category}
                </span>
              </td>
              <td className={`py-4 text-sm font-mono text-right ${tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
              </td>
              <td className="py-4 text-center">
                <button 
                  onClick={() => handleDelete(tx.id)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-2 text-rose-300 hover:text-rose-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </td>
            </tr>
          ))}
          {transactions.length === 0 && (
            <tr>
              <td colSpan={5} className="py-12 text-center text-zinc-400 font-light italic">
                No transactions found. Start by adding one!
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function AddModal({ onClose, userId }: { onClose: () => void, userId: string }) {
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setCategory(CATEGORIES[type][0]);
  }, [type]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category) return;
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'transactions'), {
        userId,
        type,
        amount: parseFloat(amount),
        category,
        date: Timestamp.fromDate(new Date(date)),
        description,
        createdAt: serverTimestamp()
      });
      onClose();
    } catch (err) {
      console.error(err);
      alert("Failed to save transaction.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-zinc-900/40 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="relative w-full max-w-lg bg-white rounded-t-[40px] sm:rounded-[40px] shadow-2xl p-8 sm:p-10 space-y-8"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-medium tracking-tight">New Entry</h3>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-zinc-900">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Type Switch */}
          <div className="flex bg-zinc-100 p-1.5 rounded-2xl">
            <button 
              type="button"
              onClick={() => setType('expense')}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                type === 'expense' ? 'bg-white text-rose-500 shadow-sm' : 'text-zinc-400'
              }`}
            >
              EXPENSE
            </button>
            <button 
              type="button"
              onClick={() => setType('income')}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                type === 'income' ? 'bg-white text-emerald-500 shadow-sm' : 'text-zinc-400'
              }`}
            >
              INCOME
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest pl-1">Amount</label>
            <div className="relative">
              <input 
                autoFocus
                type="number" 
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full text-4xl font-light tracking-tighter bg-transparent border-b-2 border-zinc-100 focus:border-zinc-900 outline-none pb-2 transition-colors"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest pl-1">Category</label>
              <select 
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-zinc-50 border-none rounded-xl p-3 text-sm focus:ring-1 focus:ring-zinc-900 outline-none"
              >
                {CATEGORIES[type].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest pl-1">Date</label>
              <input 
                type="date" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-zinc-50 border-none rounded-xl p-3 text-sm focus:ring-1 focus:ring-zinc-900 outline-none"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest pl-1">Description (Optional)</label>
            <input 
              type="text" 
              placeholder="What was this for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-zinc-50 border-none rounded-xl p-3 text-sm focus:ring-1 focus:ring-zinc-900 outline-none"
            />
          </div>

          <button 
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-4 rounded-2xl font-bold transition-all shadow-xl ${
              type === 'income' 
                ? 'bg-emerald-500 text-white shadow-emerald-500/20 hover:bg-emerald-600' 
                : 'bg-rose-500 text-white shadow-rose-500/20 hover:bg-rose-600'
            } disabled:opacity-50`}
          >
            {isSubmitting ? 'SAVING...' : 'SAVE ENTRY'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

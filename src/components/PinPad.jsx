import { useState } from 'react';
import { X, Delete } from 'lucide-react';

export default function PinPad({ correctPin, onSuccess, onClose }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);

  const handleNum = (num) => {
    if (input.length < 4) {
      const newVal = input + num;
      setInput(newVal);
      setError(false);
      if (newVal.length === 4) checkPin(newVal);
    }
  };

  const checkPin = (val) => {
    if (val === correctPin) {
      onSuccess();
    } else {
      setError(true);
      setTimeout(() => setInput(''), 500);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 dark:border-slate-700">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">Admin Access</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X /></button>
        </div>
        <div className="flex justify-center gap-4 mb-8">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`w-4 h-4 rounded-full transition-all ${input.length > i ? (error ? 'bg-red-500' : 'bg-blue-600') : 'bg-slate-200 dark:bg-slate-600'}`} />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
            <button key={num} onClick={() => handleNum(num.toString())} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-700 text-2xl font-bold text-slate-700 dark:text-white hover:bg-slate-200 active:scale-95">{num}</button>
          ))}
          <div className="h-16"></div>
          <button onClick={() => handleNum('0')} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-700 text-2xl font-bold text-slate-700 dark:text-white hover:bg-slate-200 active:scale-95">0</button>
          <button onClick={() => setInput(prev => prev.slice(0, -1))} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-white hover:bg-red-100 hover:text-red-500 active:scale-95"><Delete /></button>
        </div>
      </div>
    </div>
  );
}
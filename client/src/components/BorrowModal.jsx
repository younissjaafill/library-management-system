import { useState } from 'react'
import { X, Clock, ShoppingCart } from 'lucide-react'
import { BORROW_PLANS } from '../lib/pricing'

export default function BorrowModal({ book, onConfirm, onClose }) {
  const [selected, setSelected] = useState(BORROW_PLANS[0].id)

  const plan = BORROW_PLANS.find(p => p.id === selected)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b">
          <div className="flex-1 mr-3">
            <h2 className="text-lg font-bold text-gray-800">Choose Borrow Period</h2>
            <p className="text-sm text-gray-500 mt-0.5 line-clamp-1">
              {book.title}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {/* Plan selector */}
        <div className="p-5 space-y-3">
          {BORROW_PLANS.map(plan => (
            <label
              key={plan.id}
              className={`flex items-center justify-between p-3 rounded-xl border-2 cursor-pointer transition
                ${selected === plan.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-blue-300'
                }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="borrowPlan"
                  value={plan.id}
                  checked={selected === plan.id}
                  onChange={() => setSelected(plan.id)}
                  className="accent-blue-600"
                />
                <div>
                  <p className="font-semibold text-gray-800 text-sm">{plan.label}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                    <Clock size={11} /> {plan.days} days
                  </p>
                </div>
              </div>
              <span className={`text-base font-bold ${selected === plan.id ? 'text-blue-600' : 'text-gray-700'}`}>
                ${plan.price.toFixed(2)}
              </span>
            </label>
          ))}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-5 border-t bg-gray-50 rounded-b-2xl">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border text-gray-600 hover:bg-gray-100 text-sm font-medium transition"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(selected, plan)}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2"
          >
            <ShoppingCart size={16} />
            Add to Cart — ${plan.price.toFixed(2)}
          </button>
        </div>
      </div>
    </div>
  )
}

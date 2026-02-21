import { useState, useEffect } from 'react'
import { useApi } from '../hooks/useApi'
import { getPlanById } from '../lib/pricing'
import toast from 'react-hot-toast'

export default function MyCheckoutsPage() {
  const api = useApi()
  const [checkouts, setCheckouts] = useState([])

  const fetch = async () => {
    const { data } = await api.get('/api/checkouts/my')
    setCheckouts(data)
  }

  useEffect(() => { fetch() }, [])

  const handleReturn = async (checkoutId) => {
    await api.post(`/api/checkouts/return/${checkoutId}`)
    toast.success('Book returned!')
    fetch()
  }

  const active = checkouts.filter(c => c.status === 'active')
  const history = checkouts.filter(c => c.status === 'returned')

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">My Books</h1>

      <h2 className="font-semibold text-gray-700 mb-3">Currently Checked Out ({active.length})</h2>
      {active.length === 0 && <p className="text-gray-500 text-sm mb-6">No active checkouts.</p>}
      <div className="space-y-3 mb-8">
        {active.map(c => {
          const plan = getPlanById(c.borrow_period)
          return (
            <div key={c.id} className={`bg-white border rounded-lg p-4 flex items-center justify-between ${c.overdue ? 'border-red-300 bg-red-50' : ''}`}>
              <div>
                <p className="font-semibold text-gray-800">{c.title}</p>
                <p className="text-sm text-gray-500">{c.author}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{plan.label}</span>
                  <span className="text-xs font-semibold text-green-700">${parseFloat(c.price || 0).toFixed(2)}</span>
                </div>
                <p className={`text-xs mt-1 ${c.overdue ? 'text-red-600 font-semibold' : 'text-gray-400'}`}>
                  {c.overdue ? '⚠️ Overdue!' : `Due: ${new Date(c.due_date).toLocaleDateString()}`}
                </p>
              </div>
              <button onClick={() => handleReturn(c.id)}
                className="bg-green-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-green-700">
                Return
              </button>
            </div>
          )
        })}
      </div>

      <h2 className="font-semibold text-gray-700 mb-3">History ({history.length})</h2>
      <div className="space-y-2">
        {history.map(c => {
          const plan = getPlanById(c.borrow_period)
          return (
            <div key={c.id} className="bg-gray-50 border rounded-lg p-3 flex items-center justify-between opacity-70">
              <div>
                <p className="font-medium text-gray-700 text-sm">{c.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-gray-400">{plan.label}</span>
                  <span className="text-xs text-gray-500">${parseFloat(c.price || 0).toFixed(2)}</span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">Returned {new Date(c.returned_at).toLocaleDateString()}</p>
              </div>
              <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded">Returned</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Trash2, ShoppingCart, MessageCircle, BookOpen } from 'lucide-react'
import { useCart } from '../contexts/CartContext'
import { useApi } from '../hooks/useApi'
import { getPlanById } from '../lib/pricing'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'

// Replace with your library's WhatsApp number (international format, no + or spaces)
// Leave empty to open WhatsApp without a pre-selected contact
const LIBRARY_WHATSAPP = import.meta.env.VITE_LIBRARY_WHATSAPP || ''

export default function CartPage() {
  const api = useApi()
  const { cartItems, cartLoading, refreshCart } = useCart()
  const [checking, setChecking] = useState(false)

  const total = cartItems.reduce((sum, item) => sum + parseFloat(item.price), 0)

  const handleRemove = async (bookId) => {
    try {
      await api.delete(`/api/cart/remove/${bookId}`)
      await refreshCart()
      toast.success('Removed from cart')
    } catch {
      toast.error('Failed to remove item')
    }
  }

  const handleWhatsAppCheckout = async () => {
    if (cartItems.length === 0) return
    setChecking(true)
    try {
      // 1. Confirm checkouts on the server
      const { data } = await api.post('/api/cart/checkout')
      await refreshCart()

      // 2. Build WhatsApp message
      const lines = [
        '📚 *Library Book Checkout Request*',
        '',
        ...data.checkouts.map((co, i) => {
          const plan = getPlanById(co.borrow_period)
          return `${i + 1}. *${co.title}* by ${co.author}\n   • Period: ${plan.label}  (${plan.days} days)\n   • Price: $${parseFloat(co.price).toFixed(2)}\n   • Due: ${new Date(co.due_date).toLocaleDateString()}`
        }),
        '',
        `💰 *Total: $${data.checkouts.reduce((s, c) => s + parseFloat(c.price), 0).toFixed(2)}*`,
        '',
        `_Checked out on ${new Date().toLocaleString()}_`,
      ]
      const message = lines.join('\n')
      const url = LIBRARY_WHATSAPP
        ? `https://wa.me/${LIBRARY_WHATSAPP}?text=${encodeURIComponent(message)}`
        : `https://wa.me/?text=${encodeURIComponent(message)}`

      window.open(url, '_blank')
      toast.success('Books checked out! Opening WhatsApp…')
    } catch (e) {
      const msg = e.response?.data?.error || 'Checkout failed'
      if (e.response?.data?.unavailable) {
        const names = e.response.data.unavailable.map(u => u.title).join(', ')
        toast.error(`Unavailable: ${names}`)
      } else {
        toast.error(msg)
      }
    } finally {
      setChecking(false)
    }
  }

  if (cartLoading) {
    return (
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <ShoppingCart size={24} /> Borrow Cart
        </h1>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-gray-200 animate-pulse rounded-xl h-20" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <ShoppingCart size={24} /> Borrow Cart
        {cartItems.length > 0 && (
          <span className="ml-2 text-sm font-normal text-gray-500">
            ({cartItems.length} {cartItems.length === 1 ? 'book' : 'books'})
          </span>
        )}
      </h1>

      {cartItems.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border">
          <BookOpen size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 mb-4">Your cart is empty.</p>
          <Link to="/" className="text-blue-600 hover:underline text-sm">Browse Books</Link>
        </div>
      ) : (
        <>
          {/* Cart items */}
          <div className="space-y-3 mb-6">
            {cartItems.map(item => {
              const plan = getPlanById(item.borrow_period)
              return (
                <div key={item.id} className="bg-white border rounded-xl p-4 flex items-center gap-4">
                  {/* Cover thumbnail */}
                  <div className="w-12 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                    {item.cover_url
                      ? <img src={item.cover_url} alt={item.title} className="w-full h-full object-cover" />
                      : <span className="text-2xl">📚</span>
                    }
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 truncate">{item.title}</p>
                    <p className="text-sm text-gray-500 truncate">{item.author}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                        {plan.label}
                      </span>
                      <span className="text-xs text-gray-400">{plan.days} days</span>
                    </div>
                  </div>

                  {/* Price + remove */}
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="font-bold text-blue-600">${parseFloat(item.price).toFixed(2)}</span>
                    <button
                      onClick={() => handleRemove(item.book_id)}
                      className="text-red-400 hover:text-red-600 transition"
                      title="Remove"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Summary + CTA */}
          <div className="bg-white border rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <span className="text-gray-600">Total ({cartItems.length} {cartItems.length === 1 ? 'book' : 'books'})</span>
              <span className="text-2xl font-bold text-gray-800">${total.toFixed(2)}</span>
            </div>
            <button
              onClick={handleWhatsAppCheckout}
              disabled={checking}
              className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition text-base"
            >
              <MessageCircle size={20} />
              {checking ? 'Processing…' : 'Checkout & Send to WhatsApp'}
            </button>
            <p className="text-xs text-gray-400 text-center mt-2">
              Books will be checked out and details sent via WhatsApp
            </p>
          </div>
        </>
      )}
    </div>
  )
}

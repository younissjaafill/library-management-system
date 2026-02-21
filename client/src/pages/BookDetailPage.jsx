import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Sparkles, BookMarked } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import { useUser, useAuth } from '@clerk/clerk-react'
import toast from 'react-hot-toast'

export default function BookDetailPage() {
  const { id } = useParams()
  const api = useApi()
  const navigate = useNavigate()
  const { user } = useUser()
  const { isSignedIn } = useAuth()
  const role = user?.publicMetadata?.role || 'member'
  const [book, setBook] = useState(null)
  const [loadingSummary, setLoadingSummary] = useState(false)

  useEffect(() => {
    api.get(`/api/books/${id}`).then(({ data }) => setBook(data))
  }, [id])

  const generateSummary = async () => {
    setLoadingSummary(true)
    try {
      const { data } = await api.post(`/api/ai/summarize/${id}`)
      setBook(b => ({ ...b, ai_summary: data.summary }))
      toast.success('AI summary generated!')
    } catch (e) { toast.error('Failed to generate summary') }
    setLoadingSummary(false)
  }

  const handleCheckout = async () => {
    if (!isSignedIn) {
      toast('Please sign in to borrow books', { icon: '🔒' })
      navigate('/sign-in')
      return
    }
    try {
      await api.post(`/api/checkouts/checkout/${id}`)
      toast.success('Checked out!')
      api.get(`/api/books/${id}`).then(({ data }) => setBook(data))
    } catch (e) { toast.error(e.response?.data?.error || 'Failed') }
  }

  if (!book) return <div className="animate-pulse bg-gray-200 h-96 rounded-lg" />

  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-gray-500 hover:text-gray-800 mb-6">
        <ArrowLeft size={16} /> Back
      </button>
      <div className="bg-white rounded-xl shadow-sm border p-4 sm:p-8">
        <div className="flex flex-col sm:flex-row gap-6">
          <div className="w-full sm:w-32 h-48 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
            {book.cover_url
              ? <img src={book.cover_url} alt={book.title} className="h-full w-full object-cover" />
              : <span className="text-5xl">📚</span>
            }
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{book.title}</h1>
            <p className="text-lg text-gray-600 mt-1">{book.author}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {book.genre && <span className="bg-blue-100 text-blue-700 text-sm px-3 py-1 rounded-full">{book.genre}</span>}
              {book.published_year && <span className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">{book.published_year}</span>}
              {book.isbn && <span className="bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">ISBN: {book.isbn}</span>}
            </div>
            <div className="mt-4">
              <span className={`font-semibold ${book.available_copies > 0 ? 'text-green-600' : 'text-red-500'}`}>
                {book.available_copies}/{book.total_copies} copies available
              </span>
            </div>
            {book.available_copies > 0 && (
              <button onClick={handleCheckout}
                className="mt-4 flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
                <BookMarked size={16} /> Checkout (14 days)
              </button>
            )}
          </div>
        </div>

        {book.description && (
          <div className="mt-6">
            <h2 className="font-semibold text-gray-700 mb-2">Description</h2>
            <p className="text-gray-600 text-sm leading-relaxed">{book.description}</p>
          </div>
        )}

        {/* AI Summary */}
        <div className="mt-6 p-4 bg-purple-50 rounded-lg border border-purple-200">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold text-purple-800 flex items-center gap-2">
              <Sparkles size={16} /> AI Summary
            </h2>
            {!book.ai_summary && isSignedIn && (
              <button onClick={generateSummary} disabled={loadingSummary}
                className="text-xs bg-purple-600 text-white px-3 py-1 rounded hover:bg-purple-700 disabled:opacity-50">
                {loadingSummary ? 'Generating...' : 'Generate'}
              </button>
            )}
          </div>
          {book.ai_summary
            ? <p className="text-purple-700 text-sm leading-relaxed">{book.ai_summary}</p>
            : <p className="text-purple-400 text-sm italic">No AI summary yet. Click Generate to create one.</p>
          }
        </div>
      </div>
    </div>
  )
}

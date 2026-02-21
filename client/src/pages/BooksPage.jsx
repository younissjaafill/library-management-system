import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Plus } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import { useUser, useAuth } from '@clerk/clerk-react'
import { useCart } from '../contexts/CartContext'
import BorrowModal from '../components/BorrowModal'
import toast from 'react-hot-toast'

export default function BooksPage() {
  const api = useApi()
  const { user } = useUser()
  const { isSignedIn } = useAuth()
  const role = user?.publicMetadata?.role || 'member'
  const { refreshCart } = useCart()
  const navigate = useNavigate()
  const [books, setBooks] = useState([])
  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  // Modal state: selectedBook = null means closed
  const [selectedBook, setSelectedBook] = useState(null)

  const fetchBooks = async () => {
    setLoading(true)
    const params = {}
    if (search) params.q = search
    if (genre) params.genre = genre
    if (availableOnly) params.available = true
    const { data } = await api.get('/api/books', { params })
    setBooks(data)
    setLoading(false)
  }

  useEffect(() => { fetchBooks() }, [search, genre, availableOnly])

  // Opens borrow modal — redirects to sign-in for unauthenticated users
  const handleBorrowClick = (book) => {
    if (!isSignedIn) {
      toast('Please sign in to borrow books', { icon: '🔒' })
      navigate('/sign-in')
      return
    }
    setSelectedBook(book)
  }

  // Called when user confirms a period in the modal
  const handleAddToCart = async (borrowPeriod) => {
    try {
      await api.post('/api/cart/add', { bookId: selectedBook.id, borrowPeriod })
      await refreshCart()
      toast.success(`"${selectedBook.title}" added to cart!`)
      setSelectedBook(null)
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to add to cart')
    }
  }

  return (
    <div>
      {/* Borrow period modal */}
      {selectedBook && (
        <BorrowModal
          book={selectedBook}
          onConfirm={handleAddToCart}
          onClose={() => setSelectedBook(null)}
        />
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Library Catalog</h1>
        {['admin', 'librarian'].includes(role) && (
          <Link to="/admin" className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
            <Plus size={16} /> Add Book
          </Link>
        )}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search by title, author, ISBN..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-3 items-center">
          <select
            className="flex-1 sm:flex-none border rounded-lg px-3 py-2 focus:outline-none text-sm"
            value={genre}
            onChange={e => setGenre(e.target.value)}
          >
            <option value="">All Genres</option>
            {['Fiction', 'Non-Fiction', 'Science', 'Science Fiction', 'History', 'Biography', 'Technology', 'Fantasy', 'Mystery'].map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer whitespace-nowrap">
            <input type="checkbox" checked={availableOnly} onChange={e => setAvailableOnly(e.target.checked)} />
            Available only
          </label>
        </div>
      </div>

      {/* Book Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="bg-gray-200 animate-pulse rounded-lg h-64" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {books.map(book => (
            <div key={book.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition group flex flex-col">
              <Link to={`/books/${book.id}`} className="flex flex-col flex-1">
                <div className="h-44 bg-gradient-to-br from-blue-100 to-blue-200 rounded-t-lg flex items-center justify-center overflow-hidden shrink-0">
                  {book.cover_url
                    ? <img src={book.cover_url} alt={book.title} className="h-full w-full object-cover" />
                    : <span className="text-4xl">📚</span>
                  }
                </div>
                <div className="p-3 flex flex-col flex-1">
                  <h3 className="font-semibold text-sm text-gray-800 line-clamp-2 group-hover:text-blue-600 leading-snug min-h-[2.5rem]">{book.title}</h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-1">{book.author}</p>
                  <div className="mt-1 min-h-[1.25rem]">
                    {book.genre && <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{book.genre}</span>}
                  </div>
                </div>
              </Link>
              <div className="px-3 pb-3 pt-1 border-t border-gray-50">
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-medium ${book.available_copies > 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {book.available_copies > 0 ? `${book.available_copies} available` : 'Unavailable'}
                  </span>
                </div>
                <button
                  onClick={() => handleBorrowClick(book)}
                  disabled={book.available_copies === 0}
                  className="w-full text-xs bg-blue-600 text-white py-1.5 rounded hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition"
                >
                  {book.available_copies > 0 ? 'Borrow' : 'Unavailable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

import { useState, useEffect } from 'react'
import { useApi } from '../hooks/useApi'
import { useUser } from '@clerk/clerk-react'
import toast from 'react-hot-toast'
import { Navigate } from 'react-router-dom'

const emptyBook = { title: '', author: '', isbn: '', genre: '', description: '', cover_url: '', total_copies: 1, published_year: '' }

export default function AdminPage() {
  const api = useApi()
  const { user } = useUser()
  const role = user?.publicMetadata?.role || 'member'
  const [tab, setTab] = useState('books')
  const [books, setBooks] = useState([])
  const [users, setUsers] = useState([])
  const [checkouts, setCheckouts] = useState([])
  const [form, setForm] = useState(emptyBook)
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)

  if (!['admin', 'librarian'].includes(role)) return <Navigate to="/" />

  const fetchBooks = async () => {
    const { data } = await api.get('/api/books')
    setBooks(data)
  }

  useEffect(() => {
    fetchBooks()
    if (role === 'admin') {
      api.get('/api/users').then(({ data }) => setUsers(data))
    }
    api.get('/api/checkouts/all').then(({ data }) => setCheckouts(data)).catch(() => {})
  }, [])

  const saveBook = async () => {
    try {
      if (editing) {
        await api.put(`/api/books/${editing}`, form)
        toast.success('Book updated!')
      } else {
        await api.post('/api/books', form)
        toast.success('Book added!')
      }
      setShowForm(false)
      setEditing(null)
      setForm(emptyBook)
      fetchBooks()
    } catch (e) { toast.error(e.response?.data?.error || 'Error saving book') }
  }

  const deleteBook = async (id) => {
    if (!confirm('Delete this book?')) return
    await api.delete(`/api/books/${id}`)
    toast.success('Deleted')
    fetchBooks()
  }

  const editBook = (book) => {
    setForm({ title: book.title, author: book.author, isbn: book.isbn || '', genre: book.genre || '', description: book.description || '', cover_url: book.cover_url || '', total_copies: book.total_copies, published_year: book.published_year || '' })
    setEditing(book.id)
    setShowForm(true)
  }

  const updateRole = async (userId, newRole) => {
    await api.put(`/api/users/${userId}/role`, { role: newRole })
    setUsers(u => u.map(x => x.id === userId ? { ...x, role: newRole } : x))
    toast.success('Role updated!')
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

      <div className="flex gap-4 mb-6 border-b">
        {['books', 'checkouts', ...(role === 'admin' ? ['users'] : [])].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`pb-2 px-1 text-sm font-medium capitalize border-b-2 transition ${tab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'books' && (
        <div>
          <button onClick={() => { setShowForm(true); setEditing(null); setForm(emptyBook) }}
            className="mb-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm">
            + Add Book
          </button>

          {showForm && (
            <div className="bg-gray-50 border rounded-xl p-6 mb-6">
              <h2 className="font-semibold mb-4">{editing ? 'Edit Book' : 'Add New Book'}</h2>
              <div className="grid grid-cols-2 gap-4">
                {['title', 'author', 'isbn', 'genre', 'cover_url'].map(field => (
                  <div key={field}>
                    <label className="text-xs text-gray-600 capitalize">{field.replace('_', ' ')}</label>
                    <input className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                      value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} />
                  </div>
                ))}
                <div>
                  <label className="text-xs text-gray-600">Published Year</label>
                  <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                    value={form.published_year} onChange={e => setForm(f => ({ ...f, published_year: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Total Copies</label>
                  <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                    value={form.total_copies} onChange={e => setForm(f => ({ ...f, total_copies: parseInt(e.target.value) }))} />
                </div>
                <div className="col-span-2">
                  <label className="text-xs text-gray-600">Description</label>
                  <textarea className="w-full border rounded-lg px-3 py-2 text-sm mt-1 h-20"
                    value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={saveBook} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">Save</button>
                <button onClick={() => setShowForm(false)} className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm">Cancel</button>
              </div>
            </div>
          )}

          <div className="bg-white border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>{['Title', 'Author', 'Genre', 'Available', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y">
                {books.map(book => (
                  <tr key={book.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{book.title}</td>
                    <td className="px-4 py-3 text-gray-600">{book.author}</td>
                    <td className="px-4 py-3 text-gray-500">{book.genre || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${book.available_copies > 0 ? 'text-green-600' : 'text-red-500'}`}>
                        {book.available_copies}/{book.total_copies}
                      </span>
                    </td>
                    <td className="px-4 py-3 flex gap-2">
                      <button onClick={() => editBook(book)} className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded hover:bg-yellow-200">Edit</button>
                      {role === 'admin' && (
                        <button onClick={() => deleteBook(book.id)} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200">Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'checkouts' && (
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>{['User', 'Book', 'Checked Out', 'Due', 'Status'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y">
              {checkouts.map(c => (
                <tr key={c.id} className={c.overdue ? 'bg-red-50' : ''}>
                  <td className="px-4 py-3 text-gray-600">{c.email}</td>
                  <td className="px-4 py-3 font-medium">{c.title}</td>
                  <td className="px-4 py-3 text-gray-500">{new Date(c.checked_out_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-gray-500">{new Date(c.due_date).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                      c.overdue ? 'bg-red-100 text-red-700' : c.status === 'returned' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {c.overdue ? 'Overdue' : c.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && role === 'admin' && (
        <div className="bg-white border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>{['Email', 'Role', 'Joined', 'Change Role'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y">
              {users.map(u => (
                <tr key={u.id}>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <select value={u.role} onChange={e => updateRole(u.id, e.target.value)}
                      className="text-xs border rounded px-2 py-1">
                      <option value="member">member</option>
                      <option value="librarian">librarian</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

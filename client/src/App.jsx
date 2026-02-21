import { Routes, Route, Navigate } from 'react-router-dom'
import { SignedOut } from '@clerk/clerk-react'
import { Toaster } from 'react-hot-toast'
import Navbar from './components/Navbar'
import BooksPage from './pages/BooksPage'
import BookDetailPage from './pages/BookDetailPage'
import MyCheckoutsPage from './pages/MyCheckoutsPage'
import AdminPage from './pages/AdminPage'
import AIChatPage from './pages/AIChatPage'
import CartPage from './pages/CartPage'
import SignInPage from './pages/SignInPage'
import { CartProvider } from './contexts/CartContext'

function Footer() {
  return (
    <footer className="mt-auto py-5 text-center text-sm text-gray-400">
      Made with{' '}
      <span className="inline-block text-red-500 animate-pulse">♥</span>
      {' '}by{' '}
      <span className="font-semibold text-gray-500">Aspire</span>
      {' '}© 2026
    </footer>
  )
}

// Redirects unauthenticated users to /sign-in
function ProtectedRoute({ children }) {
  return (
    <>
      <SignedOut>
        <Navigate to="/sign-in" replace />
      </SignedOut>
      {children}
    </>
  )
}

export default function App() {
  return (
    <CartProvider>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Toaster position="top-right" />
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
          <Routes>
            {/* Public — visible to everyone */}
            <Route path="/" element={<BooksPage />} />
            <Route path="/books/:id" element={<BookDetailPage />} />
            <Route path="/sign-in" element={<SignInPage />} />
            {/* Protected — require sign-in */}
            <Route path="/my-checkouts" element={<ProtectedRoute><MyCheckoutsPage /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
            <Route path="/ai-chat" element={<ProtectedRoute><AIChatPage /></ProtectedRoute>} />
            <Route path="/cart" element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </CartProvider>
  )
}

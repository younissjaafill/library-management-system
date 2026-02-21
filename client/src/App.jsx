import { Routes, Route } from 'react-router-dom'
import { SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react'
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

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Toaster position="top-right" />
      <SignedIn>
        <CartProvider>
          <Navbar />
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<BooksPage />} />
              <Route path="/books/:id" element={<BookDetailPage />} />
              <Route path="/my-checkouts" element={<MyCheckoutsPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/ai-chat" element={<AIChatPage />} />
              <Route path="/cart" element={<CartPage />} />
            </Routes>
          </main>
          <Footer />
        </CartProvider>
      </SignedIn>
      <SignedOut>
        <Routes>
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="*" element={<RedirectToSignIn />} />
        </Routes>
      </SignedOut>
    </div>
  )
}

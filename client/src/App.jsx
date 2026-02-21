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

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      <SignedIn>
        <CartProvider>
          <Navbar />
          <main className="max-w-7xl mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<BooksPage />} />
              <Route path="/books/:id" element={<BookDetailPage />} />
              <Route path="/my-checkouts" element={<MyCheckoutsPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/ai-chat" element={<AIChatPage />} />
              <Route path="/cart" element={<CartPage />} />
            </Routes>
          </main>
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

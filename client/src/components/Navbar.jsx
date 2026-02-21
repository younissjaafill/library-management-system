import { Link, useLocation } from 'react-router-dom'
import { UserButton, useUser } from '@clerk/clerk-react'
import { BookOpen, BookMarked, Settings, Bot, ShoppingCart } from 'lucide-react'
import { useCart } from '../contexts/CartContext'

export default function Navbar() {
  const { user } = useUser()
  const role = user?.publicMetadata?.role || 'member'
  const loc = useLocation()
  const active = (path) => loc.pathname === path ? 'text-blue-600 font-semibold' : 'text-gray-600 hover:text-blue-600'
  const { cartItems } = useCart()

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-blue-700">
          <BookOpen size={24} /> LibraryOS
        </Link>
        <div className="flex items-center gap-6">
          <Link to="/" className={`flex items-center gap-1 text-sm ${active('/')}`}>
            <BookOpen size={16} /> Books
          </Link>
          <Link to="/my-checkouts" className={`flex items-center gap-1 text-sm ${active('/my-checkouts')}`}>
            <BookMarked size={16} /> My Books
          </Link>
          <Link to="/ai-chat" className={`flex items-center gap-1 text-sm ${active('/ai-chat')}`}>
            <Bot size={16} /> AI Assistant
          </Link>
          {['admin', 'librarian'].includes(role) && (
            <Link to="/admin" className={`flex items-center gap-1 text-sm ${active('/admin')}`}>
              <Settings size={16} /> Admin
            </Link>
          )}
          {/* Cart icon with badge */}
          <Link to="/cart" className={`relative flex items-center gap-1 text-sm ${active('/cart')}`}>
            <ShoppingCart size={16} />
            Cart
            {cartItems.length > 0 && (
              <span className="absolute -top-2 -right-3 min-w-[18px] h-[18px] bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                {cartItems.length}
              </span>
            )}
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full capitalize">{role}</span>
            <UserButton afterSignOutUrl="/sign-in" />
          </div>
        </div>
      </div>
    </nav>
  )
}

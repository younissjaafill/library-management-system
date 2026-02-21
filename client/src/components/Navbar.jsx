import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { UserButton, useUser, SignedIn, SignedOut } from '@clerk/clerk-react'
import { BookOpen, BookMarked, Settings, Bot, ShoppingCart, Menu, X, LogIn } from 'lucide-react'
import { useCart } from '../contexts/CartContext'

export default function Navbar() {
  const { user } = useUser()
  const role = user?.publicMetadata?.role || 'member'
  const loc = useLocation()
  const navigate = useNavigate()
  const { cartItems } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)

  const active = (path) =>
    loc.pathname === path
      ? 'text-blue-600 font-semibold'
      : 'text-gray-600 hover:text-blue-600'

  const navLinks = (
    <>
      <Link to="/" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 text-sm py-1 ${active('/')}`}>
        <BookOpen size={16} /> Books
      </Link>
      <SignedIn>
        <Link to="/my-checkouts" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 text-sm py-1 ${active('/my-checkouts')}`}>
          <BookMarked size={16} /> My Books
        </Link>
        <Link to="/ai-chat" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 text-sm py-1 ${active('/ai-chat')}`}>
          <Bot size={16} /> AI Assistant
        </Link>
        {['admin', 'librarian'].includes(role) && (
          <Link to="/admin" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 text-sm py-1 ${active('/admin')}`}>
            <Settings size={16} /> Admin
          </Link>
        )}
        {/* Cart */}
        <Link to="/cart" onClick={() => setMobileOpen(false)} className={`relative flex items-center gap-2 text-sm py-1 ${active('/cart')}`}>
          <ShoppingCart size={16} />
          Cart
          {cartItems.length > 0 && (
            <span className="absolute -top-1 left-3 min-w-[18px] h-[18px] bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
              {cartItems.length}
            </span>
          )}
        </Link>
      </SignedIn>
    </>
  )

  return (
    <nav className="bg-white shadow-sm border-b sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-14">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-blue-700 shrink-0">
          <BookOpen size={22} /> LibraryOS
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          {navLinks}
        </div>

        {/* Desktop right side */}
        <div className="hidden md:flex items-center gap-3">
          <SignedIn>
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full capitalize">{role}</span>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
          <SignedOut>
            <button
              onClick={() => navigate('/sign-in')}
              className="flex items-center gap-1.5 text-sm bg-blue-600 text-white px-4 py-1.5 rounded-lg hover:bg-blue-700 transition font-medium"
            >
              <LogIn size={15} /> Sign In
            </button>
          </SignedOut>
        </div>

        {/* Mobile right side */}
        <div className="flex md:hidden items-center gap-2">
          <SignedIn>
            {/* Cart badge visible on mobile without opening menu */}
            <Link to="/cart" className={`relative flex items-center text-sm ${active('/cart')}`}>
              <ShoppingCart size={20} />
              {cartItems.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] bg-blue-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                  {cartItems.length}
                </span>
              )}
            </Link>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
          <SignedOut>
            <button
              onClick={() => navigate('/sign-in')}
              className="flex items-center gap-1 text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition font-medium"
            >
              <LogIn size={14} /> Sign In
            </button>
          </SignedOut>
          {/* Hamburger */}
          <button
            onClick={() => setMobileOpen(o => !o)}
            className="p-1.5 rounded-md text-gray-600 hover:bg-gray-100 transition"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t px-4 py-3 flex flex-col gap-3">
          {navLinks}
          <SignedIn>
            <div className="pt-2 border-t flex items-center gap-2">
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full capitalize">{role}</span>
            </div>
          </SignedIn>
        </div>
      )}
    </nav>
  )
}


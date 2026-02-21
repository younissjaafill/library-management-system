import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useApi } from '../hooks/useApi'
import { useAuth } from '@clerk/clerk-react'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const api = useApi()
  const { isSignedIn } = useAuth()
  const [cartItems, setCartItems] = useState([])
  const [cartLoading, setCartLoading] = useState(false)

  const refreshCart = useCallback(async () => {
    if (!isSignedIn) return
    try {
      setCartLoading(true)
      const { data } = await api.get('/api/cart')
      setCartItems(data)
    } catch {
      setCartItems([])
    } finally {
      setCartLoading(false)
    }
  }, [isSignedIn]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { refreshCart() }, [isSignedIn]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <CartContext.Provider value={{ cartItems, cartLoading, refreshCart }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)

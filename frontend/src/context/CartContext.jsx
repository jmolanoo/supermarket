import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { addToCartRequest, getCartRequest } from '../api/cart';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de CartProvider');
  return ctx;
}

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cartCount, setCartCount] = useState(0);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  const refreshCartCount = useCallback(async () => {
    if (!isAuthenticated) {
      setCartCount(0);
      return;
    }
    try {
      const { data } = await getCartRequest();
      setCartCount(data.itemCount || 0);
    } catch {
      setCartCount(0);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCartCount();
  }, [refreshCartCount]);

  const addToCart = async (variantId, quantity) => {
    const { data } = await addToCartRequest(variantId, quantity);
    setCartCount(data.itemCount ?? 0);
    return data;
  };

  return (
    <CartContext.Provider
      value={{
        cartCount,
        setCartCount,
        refreshCartCount,
        addToCart,
        loginPromptOpen,
        setLoginPromptOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

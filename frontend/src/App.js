import React, { useState, useEffect } from 'react';
import { ShoppingCart, Star, Clock, MapPin, Phone, Search, Filter, Plus, Minus, X } from 'lucide-react';
import './App.css';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Input } from './components/ui/input';
import { Badge } from './components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

function App() {
  const [currentView, setCurrentView] = useState('home'); // home, restaurant, cart, orders, restaurant-dashboard
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    address: ''
  });

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/restaurants`);
      const data = await response.json();
      setRestaurants(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching restaurants:', error);
      setLoading(false);
    }
  };

  const fetchRestaurantMenu = async (restaurantId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/restaurants/${restaurantId}/menu`);
      const data = await response.json();
      setMenuItems(data);
    } catch (error) {
      console.error('Error fetching menu:', error);
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/orders`);
      const data = await response.json();
      setOrders(data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    }
  };

  const addToCart = (item) => {
    const existingItem = cartItems.find(cartItem => cartItem.id === item.id);
    if (existingItem) {
      setCartItems(cartItems.map(cartItem =>
        cartItem.id === item.id
          ? { ...cartItem, quantity: cartItem.quantity + 1 }
          : cartItem
      ));
    } else {
      setCartItems([...cartItems, { ...item, quantity: 1 }]);
    }
  };

  const updateCartQuantity = (itemId, newQuantity) => {
    if (newQuantity === 0) {
      setCartItems(cartItems.filter(item => item.id !== itemId));
    } else {
      setCartItems(cartItems.map(item =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      ));
    }
  };

  const getCartTotal = () => {
    return cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const placeOrder = async () => {
    if (!customerInfo.name || !customerInfo.phone || !customerInfo.address || cartItems.length === 0) {
      alert('Veuillez remplir toutes les informations et ajouter des articles au panier');
      return;
    }

    const subtotal = getCartTotal();
    const deliveryFee = selectedRestaurant?.delivery_fee || 2.99;
    
    const orderData = {
      customer_id: `customer_${Date.now()}`,
      customer_name: customerInfo.name,
      customer_phone: customerInfo.phone,
      restaurant_id: selectedRestaurant.id,
      restaurant_name: selectedRestaurant.name,
      items: cartItems.map(item => ({
        menu_item_id: item.id,
        menu_item_name: item.name,
        quantity: item.quantity,
        price: item.price
      })),
      subtotal: subtotal,
      delivery_fee: deliveryFee,
      tax: 0, // Will be calculated on backend
      total: 0, // Will be calculated on backend
      delivery_address: customerInfo.address,
      status: 'pending'
    };

    try {
      const response = await fetch(`${BACKEND_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData)
      });

      if (response.ok) {
        alert('Commande passée avec succès!');
        setCartItems([]);
        setCurrentView('orders');
        fetchOrders();
      } else {
        alert('Erreur lors de la commande');
      }
    } catch (error) {
      console.error('Error placing order:', error);
      alert('Erreur lors de la commande');
    }
  };

  const selectRestaurant = async (restaurant) => {
    setSelectedRestaurant(restaurant);
    setCurrentView('restaurant');
    setMenuItems([]); // Clear previous menu items
    try {
      await fetchRestaurantMenu(restaurant.id);
    } catch (error) {
      console.error('Error loading restaurant menu:', error);
    }
  };

  const filteredRestaurants = restaurants.filter(restaurant =>
    restaurant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    restaurant.cuisine_type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupMenuByCategory = () => {
    const grouped = {};
    console.log('Grouping menu items:', menuItems); // Debug log
    menuItems.forEach(item => {
      if (!grouped[item.category]) {
        grouped[item.category] = [];
      }
      grouped[item.category].push(item);
    });
    console.log('Grouped menu:', grouped); // Debug log
    return grouped;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-red-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50">
      {/* Header */}
      <header className="bg-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <h1 
                className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent cursor-pointer"
                onClick={() => setCurrentView('home')}
              >
                FoodExpress
              </h1>
            </div>
            
            <nav className="flex items-center space-x-6">
              <Button
                variant={currentView === 'home' ? 'default' : 'ghost'}
                onClick={() => setCurrentView('home')}
              >
                Accueil
              </Button>
              <Button
                variant={currentView === 'orders' ? 'default' : 'ghost'}
                onClick={() => {
                  setCurrentView('orders');
                  fetchOrders();
                }}
              >
                Mes Commandes
              </Button>
              <Button
                variant={currentView === 'restaurant-dashboard' ? 'default' : 'ghost'}
                onClick={() => setCurrentView('restaurant-dashboard')}
              >
                Dashboard Restaurant
              </Button>
              <div className="relative">
                <Button
                  variant="outline"
                  onClick={() => setCurrentView('cart')}
                  className="relative"
                >
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  Panier
                  {cartItems.length > 0 && (
                    <Badge className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full h-5 w-5 text-xs flex items-center justify-center">
                      {cartItems.reduce((sum, item) => sum + item.quantity, 0)}
                    </Badge>
                  )}
                </Button>
              </div>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Home View */}
        {currentView === 'home' && (
          <div>
            {/* Hero Section */}
            <div className="relative rounded-2xl overflow-hidden mb-12 h-96 bg-gradient-to-r from-orange-600 to-red-600">
              <img
                src="https://images.unsplash.com/photo-1617347454431-f49d7ff5c3b1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwxfHxmb29kJTIwZGVsaXZlcnl8ZW58MHx8fHwxNzU0Mjc3OTk1fDA&ixlib=rb-4.1.0&q=85"
                alt="Food Delivery"
                className="w-full h-full object-cover mix-blend-overlay"
              />
              <div className="absolute inset-0 flex items-center justify-center text-center text-white">
                <div>
                  <h2 className="text-5xl font-bold mb-4">Livraison Rapide</h2>
                  <p className="text-xl mb-8">Vos restaurants préférés livrés en 30 minutes</p>
                  <div className="relative max-w-md mx-auto">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                    <Input
                      type="text"
                      placeholder="Rechercher un restaurant ou un plat..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-4 py-3 w-full rounded-full text-black"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Featured Categories */}
            <div className="mb-12">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Catégories Populaires</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { name: 'Pizza', icon: '🍕', color: 'bg-red-100 text-red-600' },
                  { name: 'Burgers', icon: '🍔', color: 'bg-yellow-100 text-yellow-600' },
                  { name: 'Asiatique', icon: '🍜', color: 'bg-green-100 text-green-600' },
                  { name: 'Italien', icon: '🍝', color: 'bg-blue-100 text-blue-600' }
                ].map((category) => (
                  <Card key={category.name} className="cursor-pointer hover:shadow-lg transition-shadow">
                    <CardContent className="flex flex-col items-center justify-center p-6">
                      <div className={`text-4xl mb-2 p-3 rounded-full ${category.color}`}>
                        {category.icon}
                      </div>
                      <span className="font-semibold">{category.name}</span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Restaurants Grid */}
            <div>
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Restaurants Disponibles</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRestaurants.map((restaurant) => (
                  <Card key={restaurant.id} className="cursor-pointer hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                    <div className="relative">
                      <img
                        src={restaurant.image_url || 'https://via.placeholder.com/400x200'}
                        alt={restaurant.name}
                        className="w-full h-48 object-cover rounded-t-lg"
                      />
                      <Badge className="absolute top-3 left-3 bg-green-500">
                        {restaurant.is_open ? 'Ouvert' : 'Fermé'}
                      </Badge>
                    </div>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        {restaurant.name}
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4 fill-current text-yellow-400" />
                          <span className="text-sm font-medium">{restaurant.rating}</span>
                        </div>
                      </CardTitle>
                      <CardDescription>{restaurant.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center text-sm text-gray-600">
                          <MapPin className="h-4 w-4 mr-2" />
                          {restaurant.address}
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Clock className="h-4 w-4 mr-2" />
                          {restaurant.estimated_delivery_time}
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Phone className="h-4 w-4 mr-2" />
                          {restaurant.phone}
                        </div>
                      </div>
                      <div className="flex justify-between items-center mb-4">
                        <Badge variant="outline">{restaurant.cuisine_type}</Badge>
                        <span className="text-sm text-gray-500">
                          Livraison: ${restaurant.delivery_fee}
                        </span>
                      </div>
                      <Button
                        className="w-full"
                        onClick={() => selectRestaurant(restaurant)}
                        disabled={!restaurant.is_open}
                      >
                        Commander
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Restaurant Menu View */}
        {currentView === 'restaurant' && selectedRestaurant && (
          <div>
            <div className="mb-6">
              <Button
                variant="outline"
                onClick={() => setCurrentView('home')}
                className="mb-4"
              >
                ← Retour aux restaurants
              </Button>
              
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h2 className="text-3xl font-bold text-gray-800 mb-2">{selectedRestaurant.name}</h2>
                    <p className="text-gray-600 mb-4">{selectedRestaurant.description}</p>
                    <div className="space-y-2">
                      <div className="flex items-center">
                        <Star className="h-5 w-5 fill-current text-yellow-400 mr-2" />
                        <span className="font-semibold">{selectedRestaurant.rating}</span>
                      </div>
                      <div className="flex items-center text-gray-600">
                        <Clock className="h-5 w-5 mr-2" />
                        {selectedRestaurant.estimated_delivery_time}
                      </div>
                      <div className="flex items-center text-gray-600">
                        <MapPin className="h-5 w-5 mr-2" />
                        {selectedRestaurant.address}
                      </div>
                    </div>
                  </div>
                  <div>
                    <img
                      src={selectedRestaurant.image_url || 'https://via.placeholder.com/400x200'}
                      alt={selectedRestaurant.name}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Menu Items */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Menu</h3>
              
              {menuItems.length === 0 ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto mb-4"></div>
                  <p className="text-gray-500">Chargement du menu...</p>
                </div>
              ) : Object.keys(groupMenuByCategory()).length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">Aucun menu disponible pour ce restaurant</p>
                </div>
              ) : (
                <Tabs defaultValue={Object.keys(groupMenuByCategory())[0]} className="w-full">
                  <TabsList className="grid w-full" style={{gridTemplateColumns: `repeat(${Object.keys(groupMenuByCategory()).length}, 1fr)`}}>
                    {Object.keys(groupMenuByCategory()).map((category) => (
                      <TabsTrigger key={category} value={category} className="capitalize">
                        {category === 'pizza' ? 'Pizza' :
                         category === 'burgers' ? 'Burgers' :
                         category === 'appetizers' ? 'Entrées' :
                         category === 'asian' ? 'Asiatique' :
                         category === 'mains' ? 'Plats Principaux' :
                         category === 'desserts' ? 'Desserts' :
                         category === 'beverages' ? 'Boissons' :
                         category}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  
                  {Object.entries(groupMenuByCategory()).map(([category, items]) => (
                    <TabsContent key={category} value={category} className="mt-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {items.map((item) => (
                          <Card key={item.id} className="hover:shadow-lg transition-shadow">
                            <CardContent className="p-4">
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex-1">
                                  <h4 className="font-bold text-lg mb-1">{item.name}</h4>
                                  <p className="text-gray-600 text-sm mb-2">{item.description}</p>
                                  <p className="text-lg font-bold text-orange-600">${item.price}</p>
                                  {item.preparation_time && (
                                    <p className="text-xs text-gray-500 flex items-center mt-1">
                                      <Clock className="h-3 w-3 mr-1" />
                                      {item.preparation_time} min
                                    </p>
                                  )}
                                </div>
                                {item.image_url && (
                                  <img
                                    src={item.image_url}
                                    alt={item.name}
                                    className="w-20 h-20 object-cover rounded-lg ml-4"
                                  />
                                )}
                              </div>
                              <Button
                                onClick={() => addToCart(item)}
                                className="w-full"
                                disabled={!item.available}
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Ajouter au panier
                              </Button>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              )}
            </div>
          </div>
        )}

        {/* Cart View */}
        {currentView === 'cart' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Votre Panier</h2>
            
            {cartItems.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">Votre panier est vide</p>
                <Button onClick={() => setCurrentView('home')}>
                  Parcourir les restaurants
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Cart Items */}
                <div className="lg:col-span-2">
                  <div className="space-y-4">
                    {cartItems.map((item) => (
                      <Card key={item.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="font-semibold">{item.name}</h4>
                            <p className="text-gray-600">${item.price}</p>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="font-medium">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateCartQuantity(item.id, 0)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* Order Summary & Customer Info */}
                <div className="space-y-6">
                  {/* Customer Information */}
                  <Card className="p-4">
                    <h3 className="font-semibold mb-4">Informations de livraison</h3>
                    <div className="space-y-3">
                      <Input
                        placeholder="Votre nom"
                        value={customerInfo.name}
                        onChange={(e) => setCustomerInfo({...customerInfo, name: e.target.value})}
                      />
                      <Input
                        placeholder="Numéro de téléphone"
                        value={customerInfo.phone}
                        onChange={(e) => setCustomerInfo({...customerInfo, phone: e.target.value})}
                      />
                      <Input
                        placeholder="Adresse de livraison"
                        value={customerInfo.address}
                        onChange={(e) => setCustomerInfo({...customerInfo, address: e.target.value})}
                      />
                    </div>
                  </Card>

                  {/* Order Summary */}
                  <Card className="p-4">
                    <h3 className="font-semibold mb-4">Récapitulatif</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Sous-total</span>
                        <span>${getCartTotal().toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Frais de livraison</span>
                        <span>${selectedRestaurant?.delivery_fee || '2.99'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Taxes (8%)</span>
                        <span>${(getCartTotal() * 0.08).toFixed(2)}</span>
                      </div>
                      <hr />
                      <div className="flex justify-between font-bold text-lg">
                        <span>Total</span>
                        <span>${(getCartTotal() + (selectedRestaurant?.delivery_fee || 2.99) + (getCartTotal() * 0.08)).toFixed(2)}</span>
                      </div>
                    </div>
                    <Button 
                      className="w-full mt-4" 
                      onClick={placeOrder}
                      disabled={!customerInfo.name || !customerInfo.phone || !customerInfo.address}
                    >
                      Passer la commande
                    </Button>
                  </Card>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Orders View */}
        {currentView === 'orders' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Mes Commandes</h2>
            
            {orders.length === 0 ? (
              <div className="text-center py-12">
                <Clock className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">Aucune commande trouvée</p>
                <Button onClick={() => setCurrentView('home')}>
                  Commencer à commander
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <Card key={order.id} className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-bold text-lg">{order.restaurant_name}</h3>
                        <p className="text-gray-600">Commande #{order.id.substring(0, 8)}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(order.created_at).toLocaleDateString('fr-FR', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge 
                          className={`mb-2 ${
                            order.status === 'delivered' ? 'bg-green-500' :
                            order.status === 'preparing' ? 'bg-yellow-500' :
                            order.status === 'confirmed' ? 'bg-blue-500' :
                            'bg-gray-500'
                          }`}
                        >
                          {order.status === 'pending' ? 'En attente' :
                           order.status === 'confirmed' ? 'Confirmée' :
                           order.status === 'preparing' ? 'En préparation' :
                           order.status === 'ready' ? 'Prête' :
                           order.status === 'delivered' ? 'Livrée' : 'Annulée'}
                        </Badge>
                        <p className="font-bold text-lg">${order.total.toFixed(2)}</p>
                      </div>
                    </div>
                    
                    <div className="border-t pt-4">
                      <h4 className="font-semibold mb-2">Articles commandés:</h4>
                      <ul className="space-y-1">
                        {order.items.map((item, index) => (
                          <li key={index} className="flex justify-between text-sm">
                            <span>{item.quantity}x {item.menu_item_name}</span>
                            <span>${(item.price * item.quantity).toFixed(2)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Restaurant Dashboard */}
        {currentView === 'restaurant-dashboard' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Dashboard Restaurant</h2>
            
            <Tabs defaultValue="orders" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="orders">Commandes</TabsTrigger>
                <TabsTrigger value="menu">Menu</TabsTrigger>
              </TabsList>
              
              <TabsContent value="orders">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Commandes en cours</h3>
                  {orders.filter(order => order.status !== 'delivered' && order.status !== 'cancelled').map((order) => (
                    <Card key={order.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold">Commande #{order.id.substring(0, 8)}</p>
                          <p className="text-sm text-gray-600">{order.customer_name} - {order.customer_phone}</p>
                          <p className="text-sm text-gray-500">{order.delivery_address}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">${order.total.toFixed(2)}</p>
                          <Badge className="mb-2">{order.status}</Badge>
                        </div>
                      </div>
                      
                      <div className="mt-4 flex space-x-2">
                        <Button 
                          size="sm" 
                          onClick={async () => {
                            await fetch(`${BACKEND_URL}/api/orders/${order.id}/status`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'confirmed' })
                            });
                            fetchOrders();
                          }}
                          disabled={order.status !== 'pending'}
                        >
                          Confirmer
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={async () => {
                            await fetch(`${BACKEND_URL}/api/orders/${order.id}/status`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'preparing' })
                            });
                            fetchOrders();
                          }}
                          disabled={order.status === 'pending'}
                        >
                          En préparation
                        </Button>
                        <Button 
                          size="sm" 
                          onClick={async () => {
                            await fetch(`${BACKEND_URL}/api/orders/${order.id}/status`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: 'ready' })
                            });
                            fetchOrders();
                          }}
                          disabled={order.status !== 'preparing'}
                        >
                          Prête
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </TabsContent>
              
              <TabsContent value="menu">
                <div>
                  <h3 className="text-lg font-semibold mb-4">Gestion du menu</h3>
                  <p className="text-gray-600">Fonctionnalité à venir - Gestion des articles du menu</p>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
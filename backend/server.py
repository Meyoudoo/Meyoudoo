from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from motor.motor_asyncio import AsyncIOMotorClient
from typing import List, Optional, Dict, Any
import os
import uuid
from datetime import datetime
from enum import Enum
from bson import ObjectId
import json

# Pydantic models
class UserType(str, Enum):
    CUSTOMER = "customer"
    RESTAURANT = "restaurant"
    ADMIN = "admin"

class OrderStatus(str, Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    PREPARING = "preparing"
    READY = "ready"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    phone: str
    user_type: UserType
    address: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class MenuCategory(str, Enum):
    APPETIZERS = "appetizers"
    MAINS = "mains"
    DESSERTS = "desserts"
    BEVERAGES = "beverages"
    PIZZA = "pizza"
    BURGERS = "burgers"
    ASIAN = "asian"
    ITALIAN = "italian"

class MenuItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    restaurant_id: str
    name: str
    description: str
    price: float
    category: MenuCategory
    image_url: Optional[str] = None
    available: bool = True
    preparation_time: int = 15  # minutes

class Restaurant(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    address: str
    phone: str
    email: str
    cuisine_type: str
    rating: float = 4.0
    delivery_fee: float = 2.99
    minimum_order: float = 15.0
    estimated_delivery_time: str = "30-45 min"
    image_url: Optional[str] = None
    is_open: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)

class OrderItem(BaseModel):
    menu_item_id: str
    menu_item_name: str
    quantity: int
    price: float
    special_instructions: Optional[str] = None

class Order(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    customer_id: str
    customer_name: str
    customer_phone: str
    restaurant_id: str
    restaurant_name: str
    items: List[OrderItem]
    subtotal: float
    delivery_fee: float
    tax: float
    total: float
    status: OrderStatus = OrderStatus.PENDING
    delivery_address: str
    special_instructions: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    estimated_delivery_time: Optional[str] = None

# FastAPI app
app = FastAPI(title="FoodDelivery API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(MONGO_URL)
db = client.fooddelivery

# Custom JSON encoder for MongoDB ObjectId
class JSONEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, ObjectId):
            return str(obj)
        if isinstance(obj, datetime):
            return obj.isoformat()
        return super().default(obj)

def convert_objectid(data):
    """Convert MongoDB ObjectId to string in the response data"""
    if isinstance(data, list):
        return [convert_objectid(item) for item in data]
    elif isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, ObjectId):
                data[key] = str(value)
            elif isinstance(value, datetime):
                data[key] = value.isoformat()
            elif isinstance(value, (dict, list)):
                data[key] = convert_objectid(value)
        # Remove the MongoDB _id field and replace with our custom id
        if '_id' in data:
            data.pop('_id')
        return data
    return data

@app.on_event("startup")
async def startup_event():
    # Create sample data
    await create_sample_data()

async def create_sample_data():
    # Check if data already exists
    if await db.restaurants.count_documents({}) > 0:
        return
    
    # Sample restaurants
    restaurants_data = [
        {
            "id": str(uuid.uuid4()),
            "name": "Pizza Palace",
            "description": "Authentic Italian pizzas with fresh ingredients",
            "address": "123 Main Street, Downtown",
            "phone": "+1-555-0123",
            "email": "contact@pizzapalace.com",
            "cuisine_type": "Italian",
            "rating": 4.5,
            "delivery_fee": 2.99,
            "minimum_order": 15.0,
            "estimated_delivery_time": "25-35 min",
            "image_url": "https://images.unsplash.com/photo-1526069631228-723c945bea6b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwxfHxyZXN0YXVyYW50JTIwaW50ZXJpb3J8ZW58MHx8fHwxNzU0Mjc4MDI2fDA&ixlib=rb-4.1.0&q=85",
            "is_open": True,
            "created_at": datetime.utcnow()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Burger Heaven",
            "description": "Gourmet burgers made with premium ingredients",
            "address": "456 Oak Avenue, Midtown",
            "phone": "+1-555-0456",
            "email": "hello@burgerheaven.com",
            "cuisine_type": "American",
            "rating": 4.3,
            "delivery_fee": 3.49,
            "minimum_order": 12.0,
            "estimated_delivery_time": "20-30 min",
            "image_url": "https://images.unsplash.com/photo-1494346480775-936a9f0d0877?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwyfHxyZXN0YXVyYW50JTIwaW50ZXJpb3J8ZW58MHx8fHwxNzU0Mjc4MDI2fDA&ixlib=rb-4.1.0&q=85",
            "is_open": True,
            "created_at": datetime.utcnow()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Asian Fusion",
            "description": "Modern Asian cuisine with a contemporary twist",
            "address": "789 Pine Road, Eastside",
            "phone": "+1-555-0789",
            "email": "info@asianfusion.com",
            "cuisine_type": "Asian",
            "rating": 4.7,
            "delivery_fee": 2.49,
            "minimum_order": 20.0,
            "estimated_delivery_time": "35-45 min",
            "image_url": "https://images.unsplash.com/photo-1526069631228-723c945bea6b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwxfHxyZXN0YXVyYW50JTIwaW50ZXJpb3J8ZW58MHx8fHwxNzU0Mjc4MDI2fDA&ixlib=rb-4.1.0&q=85",
            "is_open": True,
            "created_at": datetime.utcnow()
        }
    ]
    
    await db.restaurants.insert_many(restaurants_data)
    
    # Sample menu items for each restaurant
    pizza_restaurant_id = restaurants_data[0]["id"]
    burger_restaurant_id = restaurants_data[1]["id"]
    asian_restaurant_id = restaurants_data[2]["id"]
    
    menu_items = [
        # Pizza Palace items
        {
            "id": str(uuid.uuid4()),
            "restaurant_id": pizza_restaurant_id,
            "name": "Margherita Pizza",
            "description": "Classic pizza with fresh tomatoes, mozzarella, and basil",
            "price": 16.99,
            "category": "pizza",
            "image_url": "https://images.unsplash.com/photo-1662186342592-5b1236e95a4e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwyfHxwaXp6YSUyMGJ1cmdlcnxlbnwwfHx8fDE3NTQyNzgwMzJ8MA&ixlib=rb-4.1.0&q=85",
            "available": True,
            "preparation_time": 20
        },
        {
            "id": str(uuid.uuid4()),
            "restaurant_id": pizza_restaurant_id,
            "name": "Pepperoni Pizza",
            "description": "Traditional pepperoni pizza with mozzarella cheese",
            "price": 18.99,
            "category": "pizza",
            "image_url": "https://images.unsplash.com/photo-1662186342592-5b1236e95a4e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwyfHxwaXp6YSUyMGJ1cmdlcnxlbnwwfHx8fDE3NTQyNzgwMzJ8MA&ixlib=rb-4.1.0&q=85",
            "available": True,
            "preparation_time": 20
        },
        {
            "id": str(uuid.uuid4()),
            "restaurant_id": pizza_restaurant_id,
            "name": "Caesar Salad",
            "description": "Fresh romaine lettuce with parmesan and croutons",
            "price": 12.99,
            "category": "appetizers",
            "available": True,
            "preparation_time": 10
        },
        # Burger Heaven items
        {
            "id": str(uuid.uuid4()),
            "restaurant_id": burger_restaurant_id,
            "name": "Classic Cheeseburger",
            "description": "Beef patty with cheese, lettuce, tomato, and special sauce",
            "price": 14.99,
            "category": "burgers",
            "image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxwaXp6YSUyMGJ1cmdlcnxlbnwwfHx8fDE3NTQyNzgwMzJ8MA&ixlib=rb-4.1.0&q=85",
            "available": True,
            "preparation_time": 15
        },
        {
            "id": str(uuid.uuid4()),
            "restaurant_id": burger_restaurant_id,
            "name": "BBQ Bacon Burger",
            "description": "Double beef patty with BBQ sauce, bacon, and onion rings",
            "price": 17.99,
            "category": "burgers",
            "image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxwaXp6YSUyMGJ1cmdlcnxlbnwwfHx8fDE3NTQyNzgwMzJ8MA&ixlib=rb-4.1.0&q=85",
            "available": True,
            "preparation_time": 18
        },
        {
            "id": str(uuid.uuid4()),
            "restaurant_id": burger_restaurant_id,
            "name": "Sweet Potato Fries",
            "description": "Crispy sweet potato fries with garlic aioli",
            "price": 8.99,
            "category": "appetizers",
            "available": True,
            "preparation_time": 12
        },
        # Asian Fusion items
        {
            "id": str(uuid.uuid4()),
            "restaurant_id": asian_restaurant_id,
            "name": "Pad Thai",
            "description": "Traditional Thai noodles with shrimp, tofu, and peanuts",
            "price": 15.99,
            "category": "asian",
            "available": True,
            "preparation_time": 18
        },
        {
            "id": str(uuid.uuid4()),
            "restaurant_id": asian_restaurant_id,
            "name": "Chicken Teriyaki Bowl",
            "description": "Grilled chicken with teriyaki sauce over steamed rice",
            "price": 13.99,
            "category": "asian",
            "available": True,
            "preparation_time": 15
        }
    ]
    
    await db.menu_items.insert_many(menu_items)
    print("Sample data created successfully!")

# API Routes

@app.get("/api/restaurants")
async def get_restaurants():
    restaurants = await db.restaurants.find().to_list(100)
    return convert_objectid(restaurants)

@app.get("/api/restaurants/{restaurant_id}")
async def get_restaurant(restaurant_id: str):
    restaurant = await db.restaurants.find_one({"id": restaurant_id})
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return convert_objectid(restaurant)

@app.get("/api/restaurants/{restaurant_id}/menu")
async def get_restaurant_menu(restaurant_id: str):
    menu_items = await db.menu_items.find({"restaurant_id": restaurant_id}).to_list(100)
    return convert_objectid(menu_items)

@app.post("/api/orders")
async def create_order(order: Order):
    # Calculate total
    tax = order.subtotal * 0.08  # 8% tax
    order.tax = round(tax, 2)
    order.total = round(order.subtotal + order.delivery_fee + order.tax, 2)
    order.estimated_delivery_time = "30-45 min"
    
    # Insert order
    result = await db.orders.insert_one(order.dict())
    
    return {"message": "Order created successfully", "order_id": order.id}

@app.get("/api/orders")
async def get_orders(customer_id: Optional[str] = None, restaurant_id: Optional[str] = None):
    query = {}
    if customer_id:
        query["customer_id"] = customer_id
    if restaurant_id:
        query["restaurant_id"] = restaurant_id
    
    orders = await db.orders.find(query).sort("created_at", -1).to_list(100)
    return convert_objectid(orders)

@app.get("/api/orders/{order_id}")
async def get_order(order_id: str):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return convert_objectid(order)

@app.put("/api/orders/{order_id}/status")
async def update_order_status(order_id: str, status_data: dict):
    new_status = status_data.get("status")
    if new_status not in [status.value for status in OrderStatus]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": new_status}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    
    return {"message": "Order status updated successfully"}

@app.get("/api/menu-items")
async def get_menu_items(category: Optional[str] = None, restaurant_id: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    if restaurant_id:
        query["restaurant_id"] = restaurant_id
    
    menu_items = await db.menu_items.find(query).to_list(100)
    return convert_objectid(menu_items)

@app.get("/api/")
async def root():
    return {"message": "Food Delivery API is running!"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
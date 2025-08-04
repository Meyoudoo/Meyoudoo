import requests
import sys
import json
from datetime import datetime

class FoodDeliveryAPITester:
    def __init__(self, base_url="https://73a37b26-7d62-4979-ac81-44dde1d39625.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.restaurants = []
        self.menu_items = []
        self.created_order_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, list) and len(response_data) > 0:
                        print(f"   Response: Found {len(response_data)} items")
                    elif isinstance(response_data, dict):
                        print(f"   Response keys: {list(response_data.keys())}")
                    return success, response_data
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")

            return success, response.json() if success else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "api/",
            200
        )
        return success

    def test_get_restaurants(self):
        """Test getting all restaurants"""
        success, response = self.run_test(
            "Get All Restaurants",
            "GET",
            "api/restaurants",
            200
        )
        if success and isinstance(response, list):
            self.restaurants = response
            print(f"   Found {len(self.restaurants)} restaurants")
            for restaurant in self.restaurants:
                print(f"   - {restaurant.get('name', 'Unknown')} ({restaurant.get('cuisine_type', 'Unknown')})")
        return success

    def test_get_single_restaurant(self):
        """Test getting a single restaurant by ID"""
        if not self.restaurants:
            print("❌ No restaurants available for single restaurant test")
            return False
        
        restaurant_id = self.restaurants[0]['id']
        success, response = self.run_test(
            f"Get Single Restaurant ({self.restaurants[0]['name']})",
            "GET",
            f"api/restaurants/{restaurant_id}",
            200
        )
        if success:
            print(f"   Restaurant: {response.get('name')} - {response.get('description')}")
        return success

    def test_get_restaurant_menu(self):
        """Test getting restaurant menu"""
        if not self.restaurants:
            print("❌ No restaurants available for menu test")
            return False
        
        restaurant_id = self.restaurants[0]['id']
        success, response = self.run_test(
            f"Get Restaurant Menu ({self.restaurants[0]['name']})",
            "GET",
            f"api/restaurants/{restaurant_id}/menu",
            200
        )
        if success and isinstance(response, list):
            self.menu_items = response
            print(f"   Found {len(self.menu_items)} menu items")
            for item in self.menu_items[:3]:  # Show first 3 items
                print(f"   - {item.get('name', 'Unknown')} (${item.get('price', 0)}) - {item.get('category', 'Unknown')}")
        return success

    def test_get_menu_items(self):
        """Test getting menu items with filters"""
        success, response = self.run_test(
            "Get All Menu Items",
            "GET",
            "api/menu-items",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} total menu items across all restaurants")
        return success

    def test_create_order(self):
        """Test creating an order"""
        if not self.restaurants or not self.menu_items:
            print("❌ No restaurants or menu items available for order test")
            return False

        # Create a test order with first restaurant and first menu item
        restaurant = self.restaurants[0]
        menu_item = self.menu_items[0]
        
        order_data = {
            "customer_id": f"test_customer_{int(datetime.now().timestamp())}",
            "customer_name": "Test Customer",
            "customer_phone": "+1-555-TEST",
            "restaurant_id": restaurant['id'],
            "restaurant_name": restaurant['name'],
            "items": [
                {
                    "menu_item_id": menu_item['id'],
                    "menu_item_name": menu_item['name'],
                    "quantity": 2,
                    "price": menu_item['price']
                }
            ],
            "subtotal": menu_item['price'] * 2,
            "delivery_fee": restaurant.get('delivery_fee', 2.99),
            "tax": 0,  # Will be calculated on backend
            "total": 0,  # Will be calculated on backend
            "delivery_address": "123 Test Street, Test City",
            "status": "pending"
        }

        success, response = self.run_test(
            "Create Order",
            "POST",
            "api/orders",
            200,
            data=order_data
        )
        if success and 'order_id' in response:
            self.created_order_id = response['order_id']
            print(f"   Created order ID: {self.created_order_id}")
        return success

    def test_get_orders(self):
        """Test getting all orders"""
        success, response = self.run_test(
            "Get All Orders",
            "GET",
            "api/orders",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} orders")
        return success

    def test_get_single_order(self):
        """Test getting a single order"""
        if not self.created_order_id:
            print("❌ No order ID available for single order test")
            return False

        success, response = self.run_test(
            f"Get Single Order ({self.created_order_id[:8]}...)",
            "GET",
            f"api/orders/{self.created_order_id}",
            200
        )
        if success:
            print(f"   Order status: {response.get('status')}")
            print(f"   Order total: ${response.get('total', 0)}")
        return success

    def test_update_order_status(self):
        """Test updating order status"""
        if not self.created_order_id:
            print("❌ No order ID available for status update test")
            return False

        success, response = self.run_test(
            f"Update Order Status ({self.created_order_id[:8]}...)",
            "PUT",
            f"api/orders/{self.created_order_id}/status",
            200,
            data={"status": "confirmed"}
        )
        return success

    def test_invalid_endpoints(self):
        """Test invalid endpoints return proper errors"""
        print(f"\n🔍 Testing Invalid Endpoints...")
        
        # Test invalid restaurant ID
        success, _ = self.run_test(
            "Invalid Restaurant ID",
            "GET",
            "api/restaurants/invalid-id",
            404
        )
        
        # Test invalid order ID
        invalid_order_success, _ = self.run_test(
            "Invalid Order ID",
            "GET",
            "api/orders/invalid-id",
            404
        )
        
        return success and invalid_order_success

def main():
    print("🚀 Starting Food Delivery API Tests")
    print("=" * 50)
    
    tester = FoodDeliveryAPITester()
    
    # Run all tests in sequence
    test_results = []
    
    test_results.append(tester.test_root_endpoint())
    test_results.append(tester.test_get_restaurants())
    test_results.append(tester.test_get_single_restaurant())
    test_results.append(tester.test_get_restaurant_menu())
    test_results.append(tester.test_get_menu_items())
    test_results.append(tester.test_create_order())
    test_results.append(tester.test_get_orders())
    test_results.append(tester.test_get_single_order())
    test_results.append(tester.test_update_order_status())
    test_results.append(tester.test_invalid_endpoints())
    
    # Print final results
    print("\n" + "=" * 50)
    print("📊 TEST RESULTS SUMMARY")
    print("=" * 50)
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed! API is working correctly.")
        return 0
    else:
        print("⚠️  Some tests failed. Check the details above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())
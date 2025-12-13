#!/usr/bin/env python3
"""
StyleGenie Fashion Assistant API Testing Suite
Tests all backend endpoints for functionality and integration
"""

import requests
import sys
import json
import base64
from datetime import datetime
from typing import Dict, Any, List, Tuple

# Use the public endpoint from frontend .env
BACKEND_URL = "https://looksmith-2.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

class StyleGenieAPITester:
    def __init__(self):
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})
        
        # Sample base64 image for testing (small 1x1 pixel PNG)
        self.sample_image = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
        
    def log_test(self, test_name: str, success: bool, details: str = ""):
        """Log test results"""
        self.tests_run += 1
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {test_name}")
        if details:
            print(f"    {details}")
        
        if success:
            self.tests_passed += 1
        else:
            self.failed_tests.append({"test": test_name, "details": details})
        print()

    def test_health_endpoint(self) -> bool:
        """Test the health check endpoint"""
        try:
            response = self.session.get(f"{API_BASE}/health", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                details = f"Status: {data.get('status', 'unknown')}, Timestamp: {data.get('timestamp', 'none')}"
            else:
                details = f"Status code: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Health Check", success, details)
            return success
        except Exception as e:
            self.log_test("Health Check", False, f"Exception: {str(e)}")
            return False

    def test_root_endpoint(self) -> bool:
        """Test the root API endpoint"""
        try:
            response = self.session.get(f"{API_BASE}/", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                details = f"Message: {data.get('message', 'No message')}"
            else:
                details = f"Status code: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Root API Endpoint", success, details)
            return success
        except Exception as e:
            self.log_test("Root API Endpoint", False, f"Exception: {str(e)}")
            return False

    def test_tryon_generate(self) -> bool:
        """Test virtual try-on generation"""
        try:
            payload = {
                "user_image": self.sample_image,
                "prompt": "Create a casual summer outfit",
                "occasion": "Casual Outing",
                "style_preferences": "modern and trendy"
            }
            
            response = self.session.post(f"{API_BASE}/tryon/generate", json=payload, timeout=30)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                has_required_fields = all(key in data for key in ['id', 'generated_image', 'prompt_used', 'created_at'])
                details = f"Generated ID: {data.get('id', 'none')[:8]}..., Has image: {'yes' if data.get('generated_image') else 'no'}"
                success = success and has_required_fields
            else:
                details = f"Status code: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Virtual Try-On Generation", success, details)
            return success
        except Exception as e:
            self.log_test("Virtual Try-On Generation", False, f"Exception: {str(e)}")
            return False

    def test_garment_tryon(self) -> bool:
        """Test garment-specific try-on"""
        try:
            payload = {
                "user_image": self.sample_image,
                "garment_image": self.sample_image,
                "prompt": "Try on this garment naturally",
                "garment_type": "top"
            }
            
            response = self.session.post(f"{API_BASE}/tryon/garment", json=payload, timeout=30)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                has_required_fields = all(key in data for key in ['id', 'generated_image', 'prompt_used', 'created_at'])
                details = f"Generated ID: {data.get('id', 'none')[:8]}..., Has image: {'yes' if data.get('generated_image') else 'no'}"
                success = success and has_required_fields
            else:
                details = f"Status code: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Garment Try-On", success, details)
            return success
        except Exception as e:
            self.log_test("Garment Try-On", False, f"Exception: {str(e)}")
            return False

    def test_stylist_chat(self) -> bool:
        """Test AI stylist chat functionality"""
        try:
            payload = {
                "messages": [
                    {"role": "user", "content": "What should I wear to a summer wedding?"}
                ],
                "occasion": "Wedding",
                "weather": "Warm",
                "location": "Beach"
            }
            
            response = self.session.post(f"{API_BASE}/stylist/chat", json=payload, timeout=20)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                has_response = bool(data.get('response'))
                details = f"Response length: {len(data.get('response', ''))}, Has suggestions: {'yes' if data.get('suggestions') else 'no'}"
                success = success and has_response
            else:
                details = f"Status code: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Stylist Chat", success, details)
            return success
        except Exception as e:
            self.log_test("Stylist Chat", False, f"Exception: {str(e)}")
            return False

    def test_wardrobe_operations(self) -> Tuple[bool, str]:
        """Test wardrobe CRUD operations"""
        item_id = None
        
        # Test adding item
        try:
            payload = {
                "name": "Test Shirt",
                "category": "top",
                "image": self.sample_image,
                "color": "blue",
                "tags": ["casual", "summer"]
            }
            
            response = self.session.post(f"{API_BASE}/wardrobe/add", json=payload, timeout=15)
            add_success = response.status_code == 200
            
            if add_success:
                data = response.json()
                item_id = data.get('id')
                details = f"Added item ID: {item_id[:8] if item_id else 'none'}..."
            else:
                details = f"Add failed - Status: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Wardrobe Add Item", add_success, details)
        except Exception as e:
            self.log_test("Wardrobe Add Item", False, f"Exception: {str(e)}")
            add_success = False

        # Test getting wardrobe
        try:
            response = self.session.get(f"{API_BASE}/wardrobe", timeout=10)
            get_success = response.status_code == 200
            
            if get_success:
                data = response.json()
                item_count = len(data) if isinstance(data, list) else 0
                details = f"Retrieved {item_count} items"
            else:
                details = f"Get failed - Status: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Wardrobe Get Items", get_success, details)
        except Exception as e:
            self.log_test("Wardrobe Get Items", False, f"Exception: {str(e)}")
            get_success = False

        # Test deleting item (if we have an ID)
        delete_success = True
        if item_id:
            try:
                response = self.session.delete(f"{API_BASE}/wardrobe/{item_id}", timeout=10)
                delete_success = response.status_code == 200
                
                if delete_success:
                    details = f"Successfully deleted item {item_id[:8]}..."
                else:
                    details = f"Delete failed - Status: {response.status_code}, Response: {response.text[:200]}"
                    
                self.log_test("Wardrobe Delete Item", delete_success, details)
            except Exception as e:
                self.log_test("Wardrobe Delete Item", False, f"Exception: {str(e)}")
                delete_success = False
        else:
            self.log_test("Wardrobe Delete Item", False, "No item ID to delete (add failed)")
            delete_success = False

        overall_success = add_success and get_success and delete_success
        return overall_success, item_id or "none"

    def test_smart_style(self) -> bool:
        """Test location-based smart styling"""
        try:
            # Using form data as per the endpoint definition
            form_data = {
                'user_image': self.sample_image,
                'location': 'Paris',
                'weather': 'Cool',
                'event_type': 'Business meeting'
            }
            
            # Remove Content-Type header for form data
            headers = {k: v for k, v in self.session.headers.items() if k.lower() != 'content-type'}
            response = requests.post(f"{API_BASE}/smart-style", data=form_data, headers=headers, timeout=30)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                has_image = bool(data.get('generated_image'))
                has_context = bool(data.get('styling_context'))
                details = f"Has generated image: {has_image}, Has context: {has_context}"
                success = success and has_image
            else:
                details = f"Status code: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Smart Style Generation", success, details)
            return success
        except Exception as e:
            self.log_test("Smart Style Generation", False, f"Exception: {str(e)}")
            return False

    def test_steal_look(self) -> bool:
        """Test steal the look functionality"""
        try:
            payload = {
                "user_image": self.sample_image,
                "celebrity_image": self.sample_image,
                "budget": "budget friendly",
                "style_focus": "complete look"
            }
            
            response = self.session.post(f"{API_BASE}/steal-look", json=payload, timeout=30)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                has_image = bool(data.get('generated_image'))
                has_products = bool(data.get('product_suggestions'))
                details = f"Has generated image: {has_image}, Has product suggestions: {has_products}"
                success = success and has_image
            else:
                details = f"Status code: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Steal the Look", success, details)
            return success
        except Exception as e:
            self.log_test("Steal the Look", False, f"Exception: {str(e)}")
            return False

    def test_wardrobe_styling(self) -> bool:
        """Test styling from wardrobe"""
        try:
            # First add an item to wardrobe for testing
            add_payload = {
                "name": "Test Styling Shirt",
                "category": "top",
                "image": self.sample_image,
                "color": "white"
            }
            
            add_response = self.session.post(f"{API_BASE}/wardrobe/add", json=add_payload, timeout=10)
            
            if add_response.status_code != 200:
                self.log_test("Wardrobe Styling (Setup)", False, "Failed to add test item")
                return False
            
            # Now test styling
            form_data = {
                'occasion': 'Office',
                'mood': 'professional',
                'weather': 'moderate'
            }
            
            # Remove Content-Type header for form data
            headers = {k: v for k, v in self.session.headers.items() if k.lower() != 'content-type'}
            response = requests.post(f"{API_BASE}/wardrobe/style", data=form_data, headers=headers, timeout=20)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                has_suggestions = bool(data.get('suggestions'))
                item_count = data.get('wardrobe_items_count', 0)
                details = f"Has suggestions: {has_suggestions}, Wardrobe items: {item_count}"
            else:
                details = f"Status code: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Wardrobe Styling", success, details)
            return success
        except Exception as e:
            self.log_test("Wardrobe Styling", False, f"Exception: {str(e)}")
            return False

    def test_tryon_history(self) -> bool:
        """Test try-on history retrieval"""
        try:
            response = self.session.get(f"{API_BASE}/history/tryons", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                tryons = data.get('tryons', [])
                details = f"Retrieved {len(tryons)} try-on history items"
            else:
                details = f"Status code: {response.status_code}, Response: {response.text[:200]}"
                
            self.log_test("Try-On History", success, details)
            return success
        except Exception as e:
            self.log_test("Try-On History", False, f"Exception: {str(e)}")
            return False

    def run_all_tests(self) -> Dict[str, Any]:
        """Run all API tests and return results"""
        print("🧪 Starting StyleGenie API Test Suite")
        print(f"🔗 Testing against: {API_BASE}")
        print("=" * 60)
        
        # Basic connectivity tests
        health_ok = self.test_health_endpoint()
        root_ok = self.test_root_endpoint()
        
        # Core functionality tests
        tryon_ok = self.test_tryon_generate()
        garment_ok = self.test_garment_tryon()
        chat_ok = self.test_stylist_chat()
        
        # Wardrobe tests
        wardrobe_ok, wardrobe_item_id = self.test_wardrobe_operations()
        wardrobe_style_ok = self.test_wardrobe_styling()
        
        # Advanced features
        smart_style_ok = self.test_smart_style()
        steal_look_ok = self.test_steal_look()
        history_ok = self.test_tryon_history()
        
        # Calculate results
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed ({success_rate:.1f}%)")
        
        if self.failed_tests:
            print("\n❌ Failed Tests:")
            for failed in self.failed_tests:
                print(f"  - {failed['test']}: {failed['details']}")
        
        # Categorize results
        basic_endpoints = health_ok and root_ok
        core_features = tryon_ok and garment_ok and chat_ok
        wardrobe_features = wardrobe_ok and wardrobe_style_ok
        advanced_features = smart_style_ok and steal_look_ok and history_ok
        
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "success_rate": success_rate,
            "basic_endpoints": basic_endpoints,
            "core_features": core_features,
            "wardrobe_features": wardrobe_features,
            "advanced_features": advanced_features,
            "failed_tests": self.failed_tests,
            "backend_accessible": health_ok,
            "api_key_working": tryon_ok or chat_ok,  # These require API key
        }

def main():
    """Main test execution"""
    tester = StyleGenieAPITester()
    results = tester.run_all_tests()
    
    # Return appropriate exit code
    if results["success_rate"] >= 80:
        print("\n✅ Backend tests mostly successful!")
        return 0
    elif results["success_rate"] >= 50:
        print("\n⚠️  Backend has some issues but core functionality works")
        return 1
    else:
        print("\n❌ Backend has major issues")
        return 2

if __name__ == "__main__":
    sys.exit(main())
import requests
import sys
import json
from datetime import datetime

class LanguageBridgeAPITester:
    def __init__(self, base_url="https://lang-bridge-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.user_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)

            print(f"   Status Code: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 500:
                        print(f"   Response: {response_data}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_register(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        username = f"testuser{timestamp}"
        password = "testpass123"
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "api/auth/register",
            200,
            data={"username": username, "password": password}
        )
        
        if success and 'token' in response:
            self.token = response['token']
            if 'user' in response:
                self.user_id = response['user'].get('id')
            print(f"   Registered user: {username}")
            return True, username, password
        return False, None, None

    def test_login(self, username, password):
        """Test user login"""
        success, response = self.run_test(
            "User Login",
            "POST",
            "api/auth/login",
            200,
            data={"username": username, "password": password}
        )
        
        if success and 'token' in response:
            self.token = response['token']
            if 'user' in response:
                self.user_id = response['user'].get('id')
            return True
        return False

    def test_translate_text(self):
        """Test text translation RO->FR"""
        success, response = self.run_test(
            "Text Translation RO->FR",
            "POST",
            "api/translate/text",
            200,
            data={"text": "Bună ziua", "from_lang": "ro", "to_lang": "fr"}
        )
        return success

    def test_translate_text_fr_ro(self):
        """Test text translation FR->RO"""
        success, response = self.run_test(
            "Text Translation FR->RO",
            "POST",
            "api/translate/text",
            200,
            data={"text": "Bonjour", "from_lang": "fr", "to_lang": "ro"}
        )
        return success

    def test_dex_search(self):
        """Test DEX search functionality"""
        success, response = self.run_test(
            "DEX Search Romanian",
            "POST",
            "api/dex/search",
            200,
            data={"word": "dragoste", "language": "ro"}
        )
        return success

    def test_dex_search_french(self):
        """Test DEX search for French"""
        success, response = self.run_test(
            "DEX Search French",
            "POST",
            "api/dex/search",
            200,
            data={"word": "amour", "language": "fr"}
        )
        return success

    def test_jw_question(self):
        """Test JW question functionality"""
        success, response = self.run_test(
            "JW Question",
            "POST",
            "api/jw/question",
            200,
            data={"question": "Ce înseamnă să fii credincios?", "response_style": "Informal și prietenos"}
        )
        return success

    def test_profile_get(self):
        """Test getting user profile"""
        success, response = self.run_test(
            "Get Profile",
            "GET",
            "api/profile",
            200
        )
        return success

    def test_profile_update_style(self):
        """Test updating profile style"""
        success, response = self.run_test(
            "Update Profile Style",
            "PUT",
            "api/profile/style",
            200,
            data={"personal_style": "Răspunde într-un mod detaliat și academic"}
        )
        return success

    def test_translation_history(self):
        """Test getting translation history"""
        success, response = self.run_test(
            "Get Translation History",
            "GET",
            "api/history/translations",
            200
        )
        return success

def main():
    print("🚀 Starting Language Bridge API Tests")
    print("=" * 50)
    
    # Setup
    tester = LanguageBridgeAPITester()
    
    # Test registration and login
    reg_success, username, password = tester.test_register()
    if not reg_success:
        print("❌ Registration failed, stopping tests")
        return 1

    # Test login with the registered user
    if not tester.test_login(username, password):
        print("❌ Login failed, stopping tests")
        return 1

    # Test all authenticated endpoints
    print("\n📋 Testing authenticated endpoints...")
    
    # Translation tests
    tester.test_translate_text()
    tester.test_translate_text_fr_ro()
    
    # DEX tests
    tester.test_dex_search()
    tester.test_dex_search_french()
    
    # JW question test
    tester.test_jw_question()
    
    # Profile tests
    tester.test_profile_get()
    tester.test_profile_update_style()
    
    # History test
    tester.test_translation_history()

    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())
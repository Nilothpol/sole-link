#!/usr/bin/env python3
"""
SoulLink Backend API Test Suite
Tests all backend endpoints for the couple chat app
"""

import requests
import json
import time
from datetime import datetime
import os
import sys

# Backend URL from frontend .env
BACKEND_URL = "https://couple-chat-9.preview.emergentagent.com/api"

class SoulLinkAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.session = requests.Session()
        self.test_results = []
        
    def log_test(self, test_name, success, details="", response_time=0):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "response_time": response_time,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if details:
            print(f"   Details: {details}")
        if response_time > 0:
            print(f"   Response time: {response_time:.3f}s")
        print()
    
    def test_health_check(self):
        """Test API health check endpoint"""
        try:
            start_time = time.time()
            response = self.session.get(f"{self.base_url}/")
            response_time = time.time() - start_time
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "SoulLink" in data["message"]:
                    self.log_test("API Health Check", True, 
                                f"Status: {response.status_code}, Message: {data['message']}", 
                                response_time)
                    return True
                else:
                    self.log_test("API Health Check", False, 
                                f"Unexpected response format: {data}", response_time)
                    return False
            else:
                self.log_test("API Health Check", False, 
                            f"Status: {response.status_code}, Response: {response.text}", 
                            response_time)
                return False
                
        except Exception as e:
            self.log_test("API Health Check", False, f"Connection error: {str(e)}")
            return False
    
    def test_auth_middleware(self):
        """Test authentication middleware on protected endpoints"""
        protected_endpoints = [
            "/users/profile",
            "/users/partner", 
            "/partner/connect",
            "/chat/messages",
            "/memories",
            "/partner/breakup"
        ]
        
        all_passed = True
        
        for endpoint in protected_endpoints:
            try:
                start_time = time.time()
                
                # Test without auth header - use appropriate HTTP method
                if endpoint in ["/partner/connect", "/partner/breakup"]:
                    response = self.session.post(f"{self.base_url}{endpoint}")
                elif endpoint == "/chat/messages" and endpoint.endswith("messages"):
                    # For POST endpoints, use POST
                    if endpoint == "/chat/messages":
                        response = self.session.post(f"{self.base_url}{endpoint}")
                    else:
                        response = self.session.get(f"{self.base_url}{endpoint}")
                elif endpoint == "/memories":
                    response = self.session.post(f"{self.base_url}{endpoint}")
                else:
                    response = self.session.get(f"{self.base_url}{endpoint}")
                response_time = time.time() - start_time
                
                if response.status_code == 403:
                    # FastAPI returns 403 for missing auth header
                    self.log_test(f"Auth Middleware - {endpoint} (no auth)", True,
                                f"Correctly rejected with 403", response_time)
                elif response.status_code == 401:
                    # Some might return 401
                    self.log_test(f"Auth Middleware - {endpoint} (no auth)", True,
                                f"Correctly rejected with 401", response_time)
                else:
                    self.log_test(f"Auth Middleware - {endpoint} (no auth)", False,
                                f"Expected 401/403, got {response.status_code}", response_time)
                    all_passed = False
                
                # Test with invalid auth header
                headers = {"Authorization": "Bearer invalid_token"}
                start_time = time.time()
                response = self.session.get(f"{self.base_url}{endpoint}", headers=headers)
                response_time = time.time() - start_time
                
                if response.status_code == 401:
                    self.log_test(f"Auth Middleware - {endpoint} (invalid token)", True,
                                f"Correctly rejected invalid token", response_time)
                else:
                    self.log_test(f"Auth Middleware - {endpoint} (invalid token)", False,
                                f"Expected 401, got {response.status_code}: {response.text}", response_time)
                    all_passed = False
                    
            except Exception as e:
                self.log_test(f"Auth Middleware - {endpoint}", False, f"Error: {str(e)}")
                all_passed = False
        
        return all_passed
    
    def test_user_profile_endpoints(self):
        """Test user profile endpoints structure"""
        
        # Test POST /users/profile structure
        try:
            profile_data = {
                "name": "Emma Johnson",
                "loveQuote": "You are my sunshine ☀️",
                "photoURL": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=",
                "instagram": "@emma_j",
                "spotify": "emma.johnson",
                "twitter": "@emmaj"
            }
            
            headers = {"Authorization": "Bearer fake_token", "Content-Type": "application/json"}
            start_time = time.time()
            response = self.session.post(f"{self.base_url}/users/profile", 
                                       json=profile_data, headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                self.log_test("POST /users/profile - Structure", True,
                            "Endpoint exists and requires auth (401)", response_time)
            else:
                self.log_test("POST /users/profile - Structure", False,
                            f"Unexpected status: {response.status_code}, Response: {response.text}", 
                            response_time)
                
        except Exception as e:
            self.log_test("POST /users/profile - Structure", False, f"Error: {str(e)}")
        
        # Test GET /users/profile
        try:
            headers = {"Authorization": "Bearer fake_token"}
            start_time = time.time()
            response = self.session.get(f"{self.base_url}/users/profile", headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                self.log_test("GET /users/profile - Structure", True,
                            "Endpoint exists and requires auth (401)", response_time)
            else:
                self.log_test("GET /users/profile - Structure", False,
                            f"Unexpected status: {response.status_code}", response_time)
                
        except Exception as e:
            self.log_test("GET /users/profile - Structure", False, f"Error: {str(e)}")
        
        # Test GET /users/partner
        try:
            headers = {"Authorization": "Bearer fake_token"}
            start_time = time.time()
            response = self.session.get(f"{self.base_url}/users/partner", headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                self.log_test("GET /users/partner - Structure", True,
                            "Endpoint exists and requires auth (401)", response_time)
            else:
                self.log_test("GET /users/partner - Structure", False,
                            f"Unexpected status: {response.status_code}", response_time)
                
        except Exception as e:
            self.log_test("GET /users/partner - Structure", False, f"Error: {str(e)}")
    
    def test_partner_connection_endpoint(self):
        """Test partner connection endpoint"""
        try:
            connection_data = {"partnerCode": "ABC123"}
            headers = {"Authorization": "Bearer fake_token", "Content-Type": "application/json"}
            
            start_time = time.time()
            response = self.session.post(f"{self.base_url}/partner/connect", 
                                       json=connection_data, headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                self.log_test("POST /partner/connect - Structure", True,
                            "Endpoint exists and requires auth (401)", response_time)
            else:
                self.log_test("POST /partner/connect - Structure", False,
                            f"Unexpected status: {response.status_code}, Response: {response.text}", 
                            response_time)
                
        except Exception as e:
            self.log_test("POST /partner/connect - Structure", False, f"Error: {str(e)}")
    
    def test_chat_endpoints(self):
        """Test chat endpoints"""
        
        # Test POST /chat/messages
        try:
            message_data = {
                "message": "Hello my love! 💕",
                "type": "text"
            }
            headers = {"Authorization": "Bearer fake_token", "Content-Type": "application/json"}
            
            start_time = time.time()
            response = self.session.post(f"{self.base_url}/chat/messages", 
                                       json=message_data, headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                self.log_test("POST /chat/messages - Structure", True,
                            "Endpoint exists and requires auth (401)", response_time)
            else:
                self.log_test("POST /chat/messages - Structure", False,
                            f"Unexpected status: {response.status_code}, Response: {response.text}", 
                            response_time)
                
        except Exception as e:
            self.log_test("POST /chat/messages - Structure", False, f"Error: {str(e)}")
        
        # Test GET /chat/messages
        try:
            headers = {"Authorization": "Bearer fake_token"}
            start_time = time.time()
            response = self.session.get(f"{self.base_url}/chat/messages", headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                self.log_test("GET /chat/messages - Structure", True,
                            "Endpoint exists and requires auth (401)", response_time)
            else:
                self.log_test("GET /chat/messages - Structure", False,
                            f"Unexpected status: {response.status_code}", response_time)
                
        except Exception as e:
            self.log_test("GET /chat/messages - Structure", False, f"Error: {str(e)}")
    
    def test_memories_endpoints(self):
        """Test memories endpoints"""
        
        # Test POST /memories
        try:
            memory_data = {
                "title": "Our First Date 💕",
                "description": "The most magical evening ever",
                "mediaURLs": ["data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD//gA7Q1JFQVRPUjogZ2QtanBlZyB2MS4wICh1c2luZyBJSkcgSlBFRyB2ODApLCBxdWFsaXR5ID0gOTAK/9sAQwADAgIDAgIDAwMDBAMDBAUIBQUEBAUKBwcGCAwKDAwLCgsLDQ4SEA0OEQ4LCxAWEBETFBUVFQwPFxgWFBgSFBUU/9sAQwEDBAQFBAUJBQUJFA0LDRQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQU/8AAEQgAAQABAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBkQgUobHB0fAjM+HxFQkSQlJicvEzNDVzgpKy0hYWJzg5OjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD9/KKKKAP/2Q=="],
                "date": "2025-01-15",
                "tags": ["romantic", "dinner", "first_date"]
            }
            headers = {"Authorization": "Bearer fake_token", "Content-Type": "application/json"}
            
            start_time = time.time()
            response = self.session.post(f"{self.base_url}/memories", 
                                       json=memory_data, headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                self.log_test("POST /memories - Structure", True,
                            "Endpoint exists and requires auth (401)", response_time)
            else:
                self.log_test("POST /memories - Structure", False,
                            f"Unexpected status: {response.status_code}, Response: {response.text}", 
                            response_time)
                
        except Exception as e:
            self.log_test("POST /memories - Structure", False, f"Error: {str(e)}")
        
        # Test GET /memories
        try:
            headers = {"Authorization": "Bearer fake_token"}
            start_time = time.time()
            response = self.session.get(f"{self.base_url}/memories", headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                self.log_test("GET /memories - Structure", True,
                            "Endpoint exists and requires auth (401)", response_time)
            else:
                self.log_test("GET /memories - Structure", False,
                            f"Unexpected status: {response.status_code}", response_time)
                
        except Exception as e:
            self.log_test("GET /memories - Structure", False, f"Error: {str(e)}")
    
    def test_breakup_endpoint(self):
        """Test breakup endpoint"""
        try:
            headers = {"Authorization": "Bearer fake_token", "Content-Type": "application/json"}
            
            start_time = time.time()
            response = self.session.post(f"{self.base_url}/partner/breakup", headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                self.log_test("POST /partner/breakup - Structure", True,
                            "Endpoint exists and requires auth (401)", response_time)
            else:
                self.log_test("POST /partner/breakup - Structure", False,
                            f"Unexpected status: {response.status_code}, Response: {response.text}", 
                            response_time)
                
        except Exception as e:
            self.log_test("POST /partner/breakup - Structure", False, f"Error: {str(e)}")
    
    def test_firebase_integration(self):
        """Test Firebase integration by checking error messages"""
        try:
            # Try to access a protected endpoint and check if Firebase auth is working
            headers = {"Authorization": "Bearer eyJhbGciOiJSUzI1NiIsImtpZCI6IjFmODhiODE0MjljYzQ1MWEzMzVjMmY1Y2QwYTcxZTI0NTQyNzIwYjQiLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL3NlY3VyZXRva2VuLmdvb2dsZS5jb20vc291bC1saW5rOC0xMiIsImF1ZCI6InNvdWwtbGluazgtMTIiLCJhdXRoX3RpbWUiOjE3MzY5NzI4MDAsInVzZXJfaWQiOiJ0ZXN0X3VzZXJfaWQiLCJzdWIiOiJ0ZXN0X3VzZXJfaWQiLCJpYXQiOjE3MzY5NzI4MDAsImV4cCI6MTczNjk3NjQwMCwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsImZpcmViYXNlIjp7ImlkZW50aXRpZXMiOnsiZW1haWwiOlsidGVzdEBleGFtcGxlLmNvbSJdfSwic2lnbl9pbl9wcm92aWRlciI6InBhc3N3b3JkIn19.invalid_signature"}
            
            start_time = time.time()
            response = self.session.get(f"{self.base_url}/users/profile", headers=headers)
            response_time = time.time() - start_time
            
            if response.status_code == 401:
                try:
                    error_data = response.json()
                    if "Invalid authentication token" in error_data.get("detail", ""):
                        self.log_test("Firebase Integration", True,
                                    "Firebase auth middleware is working (proper error message)", 
                                    response_time)
                    else:
                        self.log_test("Firebase Integration", True,
                                    f"Auth working, error: {error_data.get('detail', 'Unknown')}", 
                                    response_time)
                except:
                    self.log_test("Firebase Integration", True,
                                "Firebase auth middleware is working (401 response)", response_time)
            else:
                self.log_test("Firebase Integration", False,
                            f"Expected 401, got {response.status_code}: {response.text}", 
                            response_time)
                
        except Exception as e:
            self.log_test("Firebase Integration", False, f"Error: {str(e)}")
    
    def test_database_connectivity(self):
        """Test database connectivity by checking if server starts properly"""
        try:
            # The health check endpoint should work if database is connected
            start_time = time.time()
            response = self.session.get(f"{self.base_url}/")
            response_time = time.time() - start_time
            
            if response.status_code == 200:
                self.log_test("Database Connectivity", True,
                            "Server is running, database likely connected", response_time)
            else:
                self.log_test("Database Connectivity", False,
                            f"Server not responding properly: {response.status_code}", response_time)
                
        except Exception as e:
            self.log_test("Database Connectivity", False, f"Connection error: {str(e)}")
    
    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting SoulLink Backend API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test basic connectivity first
        if not self.test_health_check():
            print("❌ Health check failed - stopping tests")
            return False
        
        # Test database connectivity
        self.test_database_connectivity()
        
        # Test Firebase integration
        self.test_firebase_integration()
        
        # Test authentication middleware
        self.test_auth_middleware()
        
        # Test all endpoint structures
        self.test_user_profile_endpoints()
        self.test_partner_connection_endpoint()
        self.test_chat_endpoints()
        self.test_memories_endpoints()
        self.test_breakup_endpoint()
        
        # Summary
        print("=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results if result["success"])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"✅ Passed: {passed_tests}")
        print(f"❌ Failed: {failed_tests}")
        print(f"Success Rate: {(passed_tests/total_tests)*100:.1f}%")
        
        if failed_tests > 0:
            print("\n🔍 FAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"  ❌ {result['test']}: {result['details']}")
        
        print("\n" + "=" * 60)
        return failed_tests == 0

def main():
    """Main test runner"""
    tester = SoulLinkAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open("/app/backend_test_results.json", "w") as f:
        json.dump({
            "timestamp": datetime.now().isoformat(),
            "backend_url": BACKEND_URL,
            "total_tests": len(tester.test_results),
            "passed": sum(1 for r in tester.test_results if r["success"]),
            "failed": sum(1 for r in tester.test_results if not r["success"]),
            "results": tester.test_results
        }, f, indent=2)
    
    print(f"\n📄 Detailed results saved to: /app/backend_test_results.json")
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
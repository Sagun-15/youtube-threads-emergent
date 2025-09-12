import requests
import sys
import time
import json
from datetime import datetime

class YouTubeThreadsAPITester:
    def __init__(self, base_url="https://vidthread.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.video_ids = []

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=10):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else f"{self.api_url}/"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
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

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timeout after {timeout}s")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test the root endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "",
            200
        )
        return success

    def test_process_valid_video(self, youtube_url):
        """Test processing a valid YouTube URL"""
        success, response = self.run_test(
            f"Process Valid Video ({youtube_url})",
            "POST",
            "process-video",
            200,
            data={"youtube_url": youtube_url}
        )
        if success and 'id' in response:
            self.video_ids.append(response['id'])
            return response['id']
        return None

    def test_process_invalid_video(self, invalid_url):
        """Test processing an invalid URL"""
        success, response = self.run_test(
            f"Process Invalid Video ({invalid_url})",
            "POST",
            "process-video",
            400,
            data={"youtube_url": invalid_url}
        )
        return success

    def test_get_processing_status(self, video_id):
        """Test getting processing status"""
        success, response = self.run_test(
            f"Get Processing Status ({video_id})",
            "GET",
            f"status/{video_id}",
            200
        )
        if success:
            print(f"   Status: {response.get('status', 'unknown')}")
            print(f"   Progress: {response.get('progress', 0)}%")
        return success, response

    def test_get_thread(self, video_id):
        """Test getting thread data"""
        success, response = self.run_test(
            f"Get Thread ({video_id})",
            "GET",
            f"thread/{video_id}",
            200
        )
        if success:
            print(f"   Title: {response.get('title', 'N/A')}")
            print(f"   Status: {response.get('status', 'N/A')}")
            print(f"   Thread Points: {len(response.get('thread_points', []))}")
        return success, response

    def test_get_all_threads(self):
        """Test getting all threads"""
        success, response = self.run_test(
            "Get All Threads",
            "GET",
            "threads",
            200
        )
        if success:
            print(f"   Total threads: {len(response)}")
        return success, response

    def test_nonexistent_video(self):
        """Test getting data for non-existent video"""
        fake_id = "nonexistent-video-id-12345"
        
        # Test status endpoint
        success1, _ = self.run_test(
            "Get Status for Non-existent Video",
            "GET",
            f"status/{fake_id}",
            404
        )
        
        # Test thread endpoint
        success2, _ = self.run_test(
            "Get Thread for Non-existent Video",
            "GET",
            f"thread/{fake_id}",
            404
        )
        
        return success1 and success2

    def wait_for_processing(self, video_id, max_wait_time=300):
        """Wait for video processing to complete"""
        print(f"\n⏳ Waiting for video {video_id} to complete processing...")
        start_time = time.time()
        
        while time.time() - start_time < max_wait_time:
            success, response = self.test_get_processing_status(video_id)
            if success:
                status = response.get('status', 'unknown')
                progress = response.get('progress', 0)
                
                if status == 'completed':
                    print(f"✅ Processing completed in {int(time.time() - start_time)}s")
                    return True
                elif status == 'failed':
                    print(f"❌ Processing failed: {response.get('message', 'Unknown error')}")
                    return False
                else:
                    print(f"   Still processing... {progress}% ({int(time.time() - start_time)}s elapsed)")
                    time.sleep(5)  # Wait 5 seconds before next check
            else:
                print("❌ Failed to get status")
                return False
        
        print(f"❌ Processing timeout after {max_wait_time}s")
        return False

def main():
    print("🚀 Starting YouTube Threads API Tests")
    print("=" * 50)
    
    # Setup
    tester = YouTubeThreadsAPITester()
    
    # Test URLs
    valid_urls = [
        "https://youtu.be/KPxTekxQjzc?si=eNGf45Ji4Iy8TaFX",
        "https://www.youtube.com/watch?v=KPxTekxQjzc", 
        "https://youtu.be/yG5d5UaGz1M?si=z-AxPe0R7kJZJ8ZL"
    ]
    
    invalid_urls = [
        "https://github.com/i-dot-ai/themefinder/blob/main/src/themefinder/core.py",
        "https://google.com",
        "not-a-url",
        ""
    ]

    # 1. Test health check
    if not tester.test_health_check():
        print("❌ Health check failed, stopping tests")
        return 1

    # 2. Test invalid URLs (should fail with 400)
    print(f"\n📋 Testing Invalid URLs")
    print("-" * 30)
    for invalid_url in invalid_urls:
        tester.test_process_invalid_video(invalid_url)

    # 3. Test non-existent video endpoints
    print(f"\n📋 Testing Non-existent Video Endpoints")
    print("-" * 30)
    tester.test_nonexistent_video()

    # 4. Test valid URL processing (just one for time efficiency)
    print(f"\n📋 Testing Valid URL Processing")
    print("-" * 30)
    test_url = valid_urls[0]  # Use first valid URL for testing
    video_id = tester.test_process_valid_video(test_url)
    
    if video_id:
        # Wait for processing to complete (with timeout)
        processing_completed = tester.wait_for_processing(video_id, max_wait_time=120)
        
        if processing_completed:
            # Test getting the completed thread
            tester.test_get_thread(video_id)
    
    # 5. Test getting all threads
    print(f"\n📋 Testing Get All Threads")
    print("-" * 30)
    tester.test_get_all_threads()

    # Print final results
    print(f"\n📊 Test Results")
    print("=" * 50)
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.video_ids:
        print(f"Video IDs created during testing: {tester.video_ids}")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())
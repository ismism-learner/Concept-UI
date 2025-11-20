from playwright.sync_api import sync_playwright, expect
import time

def verify_stress_test():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to the local server
        page.goto("http://localhost:8080/")

        # Check for Stress Test button
        btn = page.get_by_text("Stress Test (10k)")
        expect(btn).to_be_visible()

        # Click it
        btn.click()

        # Wait a bit to ensure no crash
        page.wait_for_timeout(2000)

        # Take screenshot
        page.screenshot(path="/home/jules/verification/stress_test.png")

        browser.close()

if __name__ == "__main__":
    verify_stress_test()

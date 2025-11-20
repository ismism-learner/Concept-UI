from playwright.sync_api import sync_playwright, expect
import time

def verify_updated_canvas():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to the local server
        page.goto("http://localhost:8080/")

        # Add two nodes
        page.get_by_text("Add Concept").click()
        page.wait_for_timeout(200)
        page.get_by_text("Add Concept").click()
        page.wait_for_timeout(200)

        # Screenshot for visual UI check (compact toolbar)
        page.screenshot(path="/home/jules/verification/verification_updated.png")

        browser.close()

if __name__ == "__main__":
    verify_updated_canvas()

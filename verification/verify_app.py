from playwright.sync_api import sync_playwright, expect
import time

def verify_canvas_app():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to the local server
        page.goto("http://localhost:8080/")

        # Check title
        expect(page).to_have_title("Concept Weaver")

        # Check Toolbar exists
        expect(page.locator("#toolbar")).to_be_visible()

        # Test "Add Concept"
        # Initially 0 nodes (or 0 visible custom nodes)
        # We can't easily query the canvas content via DOM, but we can take a screenshot
        # and we can check if the "Add Concept" button works without error.

        page.get_by_text("Add Concept").click()
        page.wait_for_timeout(500) # Wait for render

        # Test "Group Selection" (Should warn or do nothing if nothing selected, but we just check existence)
        expect(page.get_by_text("Group Selection")).to_be_visible()

        # Test Animation Toolbar
        expect(page.get_by_text("Animations:")).to_be_visible()
        expect(page.locator("#anim-circle")).to_be_visible()

        # Take screenshot of the UI
        page.screenshot(path="/home/jules/verification/verification.png")

        browser.close()

if __name__ == "__main__":
    verify_canvas_app()

from playwright.sync_api import sync_playwright, expect
import time

def verify_animation_menu():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to the local server
        page.goto("http://localhost:8080/")

        # Create a node
        page.get_by_text("Add Concept").click()
        page.wait_for_timeout(200)

        # Right click the node
        viewport = page.viewport_size
        cx = viewport['width'] / 2
        cy = viewport['height'] / 2
        nodeX = cx - 110 + 50
        nodeY = cy - 60 + 50

        page.mouse.move(nodeX, nodeY)
        page.mouse.down(button="right")
        page.mouse.up(button="right")

        # Check for Animation options
        expect(page.get_by_text("Anim: Static")).to_be_visible()
        expect(page.get_by_text("Anim: Infinity")).to_be_visible()

        # Screenshot
        page.screenshot(path="/home/jules/verification/verification_anim_menu.png")

        browser.close()

if __name__ == "__main__":
    verify_animation_menu()

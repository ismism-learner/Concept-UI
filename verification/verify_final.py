from playwright.sync_api import sync_playwright, expect
import time

def verify_final_state():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to the local server
        page.goto("http://localhost:8080/")

        # Create a node
        page.get_by_text("Add Concept").click()
        page.wait_for_timeout(200)

        # Test Right Click (Context Menu)
        # Move mouse to center (camera x=0,y=0 is center of screen)
        # Node is created at (center - 110, center - 60)
        # Canvas center is 50vw, 50vh

        # We need to know viewport size to click correctly.
        viewport = page.viewport_size
        cx = viewport['width'] / 2
        cy = viewport['height'] / 2

        # Node is at -110, -60 relative to center
        # screenX = (worldX - camX)*zoom + width/2
        # worldX = -110, camX = 0, zoom = 1 => screenX = -110 + cx
        nodeX = cx - 110 + 50 # +50 to hit inside node
        nodeY = cy - 60 + 50

        page.mouse.move(nodeX, nodeY)
        page.mouse.down(button="right")
        page.mouse.up(button="right")

        # Check for context menu
        page.wait_for_timeout(200)
        expect(page.locator(".context-menu")).to_be_visible()
        expect(page.get_by_text("Add Input")).to_be_visible()

        # Screenshot
        page.screenshot(path="/home/jules/verification/verification_final.png")

        browser.close()

if __name__ == "__main__":
    verify_final_state()

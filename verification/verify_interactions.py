from playwright.sync_api import sync_playwright, expect
import time

def verify_interactions():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to the local server
        page.goto("http://localhost:8080/")

        # Viewport Center
        viewport = page.viewport_size
        cx = viewport['width'] / 2
        cy = viewport['height'] / 2

        # 1. Double Click to Create Node 1 (Left)
        page.mouse.dblclick(cx - 200, cy)
        page.wait_for_timeout(100)

        # 2. Double Click to Create Node 2 (Right)
        page.mouse.dblclick(cx + 200, cy)
        page.wait_for_timeout(100)

        # 3. Right Click Drag Link (From Node 1 to Node 2)
        # Node 1 is at (cx-200, cy).
        # Drag from cx-150 (inside node 1) to cx+150 (inside node 2)
        page.mouse.move(cx - 150, cy + 20)
        page.mouse.down(button="right")
        page.mouse.move(cx + 150, cy + 20, steps=10)
        page.mouse.up(button="right")
        page.wait_for_timeout(100)

        # 4. Resize Node 1
        # Move to right edge of Node 1. Node is at (cx-200, cy), w=220. Right edge is cx+20.
        # Actually Node constructor uses (x,y) as top-left.
        # Node 1 created at (cx-200, cy). Right edge is cx-200 + 220 = cx+20.
        # Move to cx+20, cy+50.
        page.mouse.move(cx + 20, cy + 50)
        page.mouse.down()
        page.mouse.move(cx + 100, cy + 50, steps=5) # Drag right
        page.mouse.up()

        # Screenshot
        page.screenshot(path="/home/jules/verification/verification_interactions.png")

        browser.close()

if __name__ == "__main__":
    verify_interactions()

from playwright.sync_api import sync_playwright, expect
import time

def verify_clipboard_undo():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Navigate to the local server
        page.goto("http://localhost:8080/")

        viewport = page.viewport_size
        cx = viewport['width'] / 2
        cy = viewport['height'] / 2

        # 1. Create Node at center
        page.mouse.dblclick(cx, cy)
        page.wait_for_timeout(100)

        # 2. Select Node (Click it)
        # Node is at (cx, cy). (Actually constructor uses top left, so it's slightly offset from where we clicked?
        # Wait, code says: new Node(worldPos.x, worldPos.y). So top-left is exactly at mouse.
        # Click inside: cx+50, cy+50.
        page.mouse.click(cx + 50, cy + 50)

        # 3. Copy (Ctrl+C)
        page.keyboard.press("Control+c")
        page.wait_for_timeout(100)

        # 4. Paste (Ctrl+V)
        page.keyboard.press("Control+v")
        page.wait_for_timeout(100)

        # Should now be 2 nodes. New one is selected.
        # Visual verify
        page.screenshot(path="/home/jules/verification/verification_paste.png")

        # 5. Delete (Delete key)
        page.keyboard.press("Delete")
        page.wait_for_timeout(100)

        # Should be back to 1 node (original).
        page.screenshot(path="/home/jules/verification/verification_delete.png")

        # 6. Undo (Ctrl+Z) -> Should restore deleted node
        page.keyboard.press("Control+z")
        page.wait_for_timeout(100)

        # Should be back to 2 nodes.
        page.screenshot(path="/home/jules/verification/verification_undo.png")

        browser.close()

if __name__ == "__main__":
    verify_clipboard_undo()

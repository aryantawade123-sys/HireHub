"""Run with Python Playwright against the built site served by deploy/Caddyfile."""
import os
from playwright.sync_api import sync_playwright, expect

url = os.environ.get("HIREHUB_TEST_URL", "http://localhost:15233")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    static = browser.new_page(java_script_enabled=False)
    static.goto(url)
    expect(static.locator("h1")).to_contain_text("great developers")
    expect(static.locator('meta[property="og:image"]')).to_have_attribute(
        "content", "https://hirehub-aryan.onrender.com/hirehub-share.png")
    assert static.request.get(url + "/hirehub-share.png").body().startswith(bytes.fromhex("89504e47"))
    static.goto(url + "/jobs")
    expect(static.locator('link[rel="canonical"]')).to_have_count(0)
    page = browser.new_page()
    pending = []
    page.route("**/backend/jobs?**", lambda route: pending.append(route))
    page.goto(url)
    banner = page.get_by_text("Loading jobs…", exact=False)
    expect(banner).to_be_visible(timeout=8000)
    pending[0].fulfill(json={"content": []})
    expect(banner).to_have_count(0)
    expect(page.locator("h1")).to_have_count(1)
    browser.close()

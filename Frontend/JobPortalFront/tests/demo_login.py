"""Run with Python Playwright against a fresh local sandbox with both demos enabled."""
import os
from playwright.sync_api import sync_playwright

url = os.environ.get("HIREHUB_TEST_URL", "http://localhost:5173")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for entry, width in (("Job Seeker", 390), ("Employer", 1280)):
        for demo, path in (("Job Seeker", "/jobs"), ("Recruiter", "/dashboard")):
            page = browser.new_page(viewport={"width": width, "height": 850})
            page.goto(url)
            page.get_by_role("button", name="Login", exact=True).click()
            page.get_by_text("As " + entry, exact=True).click()
            with page.expect_response("**/auth/signin") as signin:
                page.get_by_role("button", name="Demo as " + demo, exact=True).click()
            assert signin.value.ok
            page.wait_for_url(url + path)
            page.get_by_label("Account options").wait_for()
            print(entry, demo, path, "passed")
            page.close()
    browser.close()

"""Run against local HireHub with Cloudinary and external AI disabled. Creates synthetic records."""
import os
import secrets
from playwright.sync_api import sync_playwright
from reportlab.pdfgen.canvas import Canvas
from io import BytesIO

url = os.getenv("HIREHUB_TEST_URL", "http://localhost:5173")
api = url + "/backend"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    def account(role, route):
        page = browser.new_page()
        page.set_default_timeout(9000)
        username = "test" + secrets.token_hex(5)
        creds = dict(username=username, password=secrets.token_hex(12)+"Ab!")
        extra = dict(companyName=username, industry="Technology") if role=="employer" else dict(dob="1996-05-10")
        data = dict(name="Test Account", email=username+"@example.com", **creds, **extra)
        assert page.request.post(api+"/auth/signup/"+role, data=data).ok
        session = page.request.post(api+"/auth/signin", data=creds).json()
        headers = {"Authorization":"Bearer "+session["token"]}
        profile = page.request.get(api+"/user/me",headers=headers).json()
        page.goto(url)
        page.evaluate("""([session,profile])=>{
            localStorage.setItem("token",session.token)
            localStorage.setItem("user",JSON.stringify(profile))
        }""", [session,profile])
        with page.expect_response("**/notifications/stream") as stream:
            page.goto(url+route,wait_until="domcontentloaded")
        assert stream.value.ok
        return page,headers

    owner, auth = account("employer","/dashboard")
    seeker, candidate = account("jobseeker","/mock-interview")
    role = dict(title="React Developer",location="Mumbai",description="Build accessible forms", requiredSkills=["React"],screeningQuestions=[])
    job = owner.request.post(api+"/jobs",headers=auth,data=role).json()["jobId"]
    pdf = BytesIO()
    cv = Canvas(pdf)
    cv.drawString(60,720,"Synthetic React Developer")
    cv.save()
    file = dict(name="sample.pdf",mimeType="application/pdf",buffer=pdf.getvalue())
    assert seeker.request.post(api+"/user/jobseeker/upload-resume",headers=candidate,multipart={"file":file}).ok
    response = seeker.request.post(api+"/applications",headers=candidate,data=dict(jobId=job,screeningAnswers=[]))
    assert response.ok, response.text()
    app = response.json()["applicationId"]
    owner.get_by_text("New application for React Developer",exact=True).first.wait_for()
    owner.get_by_text("1 application waiting for your review.").wait_for()
    owner.get_by_role("button",name="Review queue").click()
    owner.get_by_text("Pending review · 1").wait_for()
    assert owner.request.put(api+f"/applications/{app}/status",headers=auth,data={"status":"INTERVIEW"}).ok
    seeker.get_by_text("has been Interview",exact=False).first.wait_for()
    seeker.get_by_role("button",name="Notifications").click()
    seeker.get_by_text("Mark all read").click()
    print("SSE, review queue and status update passed")
    seeker.locator("#practice-role").fill("Frontend engineer")
    seeker.locator("#practice-description").fill("Build forms with React")
    seeker.get_by_text("Start mock interview").click()
    for i in range(5):
        if i==1:
            seeker.get_by_text("How did you use React",exact=False).first.wait_for()
        seeker.locator("textarea").fill("I improved an accessible form and reduced errors by 20%.")
        seeker.get_by_text("Get feedback and next question").click()
    seeker.get_by_text("Practice session complete").wait_for()
    assert seeker.locator("aside details").count()==5
    print("Five-turn practice and review passed")
    browser.close()

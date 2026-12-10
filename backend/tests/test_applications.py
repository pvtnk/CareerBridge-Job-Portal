import io
from tests.conftest import register_and_get_headers


def test_resume_upload_apply_and_recruiter_management(
    client, recruiter_headers, candidate_headers
):
    # Recruiter posts a job
    job_res = client.post(
        "/api/jobs",
        headers=recruiter_headers,
        json={
            "title": "Full Stack Engineer",
            "description": "React and Flask role",
            "skills_required": "React, Python, Flask",
            "location": "Remote",
            "salary_min": 90000,
            "salary_max": 130000,
            "employment_type": "Remote",
        },
    )
    job_id = job_res.get_json()["job"]["id"]

    # Applying without a resume is blocked
    no_resume_apply = client.post(
        f"/api/jobs/{job_id}/apply",
        headers=candidate_headers,
        json={"cover_letter": "Excited to join!"},
    )
    assert no_resume_apply.status_code == 400

    # Invalid file extension rejected
    bad_upload = client.post(
        "/api/candidate/resume",
        headers=candidate_headers,
        data={"resume": (io.BytesIO(b"not allowed"), "malware.exe")},
        content_type="multipart/form-data",
    )
    assert bad_upload.status_code == 400

    # Spoofed PDF header rejected
    spoofed_upload = client.post(
        "/api/candidate/resume",
        headers=candidate_headers,
        data={"resume": (io.BytesIO(b"<script>alert(1)</script>"), "evil.pdf")},
        content_type="multipart/form-data",
    )
    assert spoofed_upload.status_code == 400

    # Valid PDF resume upload succeeds
    good_upload = client.post(
        "/api/candidate/resume",
        headers=candidate_headers,
        data={"resume": (io.BytesIO(b"%PDF-1.4 fake pdf"), "bob_resume.pdf")},
        content_type="multipart/form-data",
    )
    assert good_upload.status_code == 200
    resume_url = good_upload.get_json()["profile"]["resume_url"]

    # Candidate applies to job
    apply_res = client.post(
        f"/api/jobs/{job_id}/apply",
        headers=candidate_headers,
        json={"cover_letter": "I have 4 years of Flask + React experience."},
    )
    assert apply_res.status_code == 201
    app_id = apply_res.get_json()["application"]["id"]

    # Duplicate application is blocked
    dup_apply = client.post(
        f"/api/jobs/{job_id}/apply",
        headers=candidate_headers,
        json={"cover_letter": "Applying again"},
    )
    assert dup_apply.status_code == 409

    # Recruiter views dashboard, all applications, and job-specific applicants
    dash_res = client.get("/api/recruiter/dashboard", headers=recruiter_headers)
    assert dash_res.status_code == 200
    assert dash_res.get_json()["stats"]["total_applications"] == 1

    all_apps_res = client.get("/api/recruiter/applications", headers=recruiter_headers)
    assert all_apps_res.status_code == 200
    assert len(all_apps_res.get_json()["applications"]) == 1

    applicants_res = client.get(
        f"/api/recruiter/jobs/{job_id}/applications", headers=recruiter_headers
    )
    assert applicants_res.status_code == 200
    assert len(applicants_res.get_json()["applications"]) == 1

    # Recruiter updates application status
    patch_res = client.patch(
        f"/api/applications/{app_id}/status",
        headers=recruiter_headers,
        json={"status": "Shortlisted", "recruiter_notes": "Strong Flask background"},
    )
    assert patch_res.status_code == 200
    assert patch_res.get_json()["application"]["status"] == "Shortlisted"

    # Candidate tracks updated status via list and single-application tracking endpoint
    my_apps = client.get("/api/candidate/applications", headers=candidate_headers)
    assert my_apps.status_code == 200
    assert my_apps.get_json()["applications"][0]["status"] == "Shortlisted"

    track_one = client.get(
        f"/api/candidate/applications/{app_id}/status", headers=candidate_headers
    )
    assert track_one.status_code == 200
    assert track_one.get_json()["application"]["status"] == "Shortlisted"

    # Authorized recruiter can download resume, unrelated recruiter cannot
    recruiter_dl = client.get(resume_url, headers=recruiter_headers)
    assert recruiter_dl.status_code == 200
    assert recruiter_dl.headers.get("X-Content-Type-Options") == "nosniff"
    assert "attachment" in recruiter_dl.headers.get("Content-Disposition", "")

    other_headers, _ = register_and_get_headers(
        client,
        {
            "full_name": "Nosey Recruiter",
            "email": "nosey@other.com",
            "password": "password123",
            "role": "recruiter",
            "company_name": "OtherCo",
        },
    )
    unauth_dl = client.get(resume_url, headers=other_headers)
    assert unauth_dl.status_code == 403

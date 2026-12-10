from tests.conftest import register_and_get_headers


def test_recruiter_job_crud_and_ownership(client, recruiter_headers, candidate_headers):
    # Candidate cannot post a job
    forbidden_post = client.post(
        "/api/jobs",
        headers=candidate_headers,
        json={
            "title": "Unauthorized Job",
            "description": "Should fail",
            "skills_required": "Python",
            "location": "Remote",
            "employment_type": "Full-time",
        },
    )
    assert forbidden_post.status_code == 403

    # Recruiter posts a job
    create_res = client.post(
        "/api/jobs",
        headers=recruiter_headers,
        json={
            "title": "Senior Python Engineer",
            "description": "Build scalable Flask APIs.",
            "requirements": "3+ years Python",
            "skills_required": "Python, Flask, MySQL",
            "location": "Austin, TX",
            "salary_min": 100000,
            "salary_max": 140000,
            "employment_type": "Full-time",
        },
    )
    assert create_res.status_code == 201
    job_id = create_res.get_json()["job"]["id"]

    # Another recruiter cannot edit or delete this job
    other_headers, _ = register_and_get_headers(
        client,
        {
            "full_name": "Other Recruiter",
            "email": "other@company.com",
            "password": "password123",
            "role": "recruiter",
            "company_name": "OtherCorp",
        },
    )
    forbidden_edit = client.put(
        f"/api/jobs/{job_id}",
        headers=other_headers,
        json={"title": "Hijacked Title"},
    )
    assert forbidden_edit.status_code == 403

    # Owning recruiter updates and deletes the job
    update_res = client.put(
        f"/api/jobs/{job_id}",
        headers=recruiter_headers,
        json={"title": "Lead Python Engineer", "salary_max": 155000},
    )
    assert update_res.status_code == 200
    assert update_res.get_json()["job"]["title"] == "Lead Python Engineer"

    del_res = client.delete(f"/api/jobs/{job_id}", headers=recruiter_headers)
    assert del_res.status_code == 200

    get_res = client.get(f"/api/jobs/{job_id}")
    assert get_res.status_code == 404


def test_job_search_filters(client, recruiter_headers):
    jobs = [
        {
            "title": "Backend Flask Developer",
            "description": "APIs and MySQL",
            "skills_required": "Python, Flask, MySQL",
            "location": "New York, NY",
            "salary_min": 95000,
            "salary_max": 120000,
            "employment_type": "Full-time",
        },
        {
            "title": "Frontend React Intern",
            "description": "Bootstrap UI components",
            "skills_required": "React, JavaScript, Bootstrap",
            "location": "Remote",
            "salary_min": 30000,
            "salary_max": 45000,
            "employment_type": "Internship",
        },
    ]
    for job in jobs:
        res = client.post("/api/jobs", headers=recruiter_headers, json=job)
        assert res.status_code == 201

    res_skills = client.get("/api/jobs?skills=Flask,MySQL")
    assert res_skills.status_code == 200
    assert res_skills.get_json()["total"] == 1
    assert res_skills.get_json()["items"][0]["title"] == "Backend Flask Developer"

    res_type = client.get("/api/jobs?employment_type=Internship&location=Remote")
    assert res_type.status_code == 200
    assert res_type.get_json()["total"] == 1
    assert res_type.get_json()["items"][0]["title"] == "Frontend React Intern"

    res_salary = client.get("/api/jobs?salary_min=90000")
    assert res_salary.status_code == 200
    assert res_salary.get_json()["total"] == 1

    # SQL injection / wildcard characters are safely parameterized
    res_sqli = client.get("/api/jobs?q=' OR 1=1 -- %_")
    assert res_sqli.status_code == 200
    assert res_sqli.get_json()["total"] == 0

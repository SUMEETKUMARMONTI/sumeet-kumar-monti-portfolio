"""Black-box checks for a disposable local database. No live model or judge required."""

import json, uuid, urllib.request, urllib.error, http.cookiejar, os

base = os.getenv("BASE_URL", "http://localhost:8088") + "/api/v1/"
client = urllib.request.build_opener(
    urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
)
token = ""


def call(path, method="GET", data=None, expected=200):
    headers = {"Content-Type": "application/json", "X-PrepPath": "1"}
    if token:
        headers["Authorization"] = "Bearer " + token
    request = urllib.request.Request(
        base + path,
        method=method,
        headers=headers,
        data=None if data is None else json.dumps(data).encode(),
    )
    try:
        response = client.open(request, timeout=45)
    except urllib.error.HTTPError as error:
        response = error
    assert response.status == expected, (path, response.status, expected)
    raw = response.read()
    if raw and expected == 200:
        return json.loads(raw)


user = {
    "email": str(uuid.uuid4()) + "@example.org",
    "name": "Smoke student",
    "password": uuid.uuid4().hex,
}
call("auth/register", "POST", user)
call("auth/register", "POST", user, 409)
token = call("auth/refresh", "POST")["token"]
call("admin/overview", expected=403)
targets = call("targets")
assert len(targets) == 36
for target in targets:
    matrix = call("targets/" + str(target["id"]))
    assert sum(s["weight"] for s in matrix) == 100
call("profile", "PUT", {"name": user["name"], "target": 20, "hours": 12})
call("ratings", "PUT", {"SQL": 4})
assert call("ratings")[0]["rating"] == 4
a = call("attempts?kind=MIXED", "POST")
path = "attempts/" + str(a["id"])
assert call("attempts", "POST")["id"] == a["id"]
assert {q["kind"] for q in a["items"]} == {"SQL", "CODE", "MCQ", "SHORT"}
assert all(q["answer"] is None and q["explanation"] is None for q in a["items"])
code = next(q for q in a["items"] if q["kind"] == "CODE")
draft = {
    "question": code["id"],
    "submit": False,
    "language": "Python",
    "source": "# draft only",
}
call(path + "/drafts", "PUT", draft)
assert call(path + "/drafts/" + str(code["id"]))[0]["source"] == draft["source"]
call(path + "/" + str(code["id"]), "PUT", {"value": "Passed"}, 400)
mcq = next(q for q in a["items"] if q["kind"] == "MCQ")
call(path + "/" + str(mcq["id"]), "PUT", {"value": mcq["choices"][0]})
assert call(path)["answers"][str(mcq["id"])] == mcq["choices"][0]
guide = {"attempt": a["id"], "question": mcq["id"], "language": "English"}
call("ai/hints", "POST", guide, 400)
report = call(path + "/submit", "POST")["report"]
if os.getenv("CHECK_AI_OFFLINE"):
    call("ai/hints", "POST", guide, 503)
    call("ai/simple", "POST", guide, 503)
    call("ai/review", "POST", {**guide, "question": code["id"], "consent": True}, 400)
    call("ai/resume", "POST", {"text": "unsafe legacy request"}, 400)
    call("ai/mentor/stream", "POST", {"text": "study"}, 503)
assert len(report["priorities"]) == 5 and report["score"] < 40
assert call(path + "/submit", "POST")["report"] == report
assert call("roadmap", "POST")
call(
    "entries",
    "POST",
    {
        "kind": "Application",
        "title": "Sample role",
        "stage": "Applied",
        "body": "Example",
    },
)
items = call("entries")["items"]
app = next(x for x in items if x["kind"] == "Application")
eid = app.pop("id")
app["stage"] = "Interview"
call("entries/" + str(eid), "PUT", app)
call("entries/" + str(eid), "DELETE")
assert len(call("resources")) >= 25
assert len(call("interviews")) >= 50
call("auth/logout", "POST")
token = ""
call("auth/refresh", "POST", expected=401)
print(
    "Session rotation, role protection, 36 targets, mixed assessment, drafts, scoring, roadmap, library and application checks passed."
)

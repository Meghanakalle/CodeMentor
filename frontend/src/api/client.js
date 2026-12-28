const API_BASE = (
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

async function request(path, options = {}) {
    const headers = {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
    };

    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
    });

    const text = await res.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = { detail: text };
        }
    }

    if (!res.ok) {
        const message =
            data?.detail ||
            data?.error ||
            (typeof data === "string" ? data : `Request failed (${res.status})`);
        throw new Error(message);
    }

    return data;
}

export function listSessions({ language = "", q = "" } = {}) {
    const params = new URLSearchParams();
    if (language) params.set("language", language);
    if (q.trim()) params.set("q", q.trim());
    const query = params.toString();
    return request(`/sessions/${query ? `?${query}` : ""}`);
}

export function createSession(payload) {
    return request("/sessions/", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export function getSession(id) {
    return request(`/sessions/${id}/`);
}

export function updateSessionFeedback(id, helpful) {
    return request(`/sessions/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ helpful }),
    });
}

export function deleteSession(id) {
    return request(`/sessions/${id}/`, {
        method: "DELETE",
    });
}

export function generatePracticeQuestions(id, count = 3) {
    return request(`/sessions/${id}/practice/`, {
        method: "POST",
        body: JSON.stringify({ count }),
    });
}
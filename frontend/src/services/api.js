function resolveApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, "");
  }

  const isLocalHttp =
    typeof window !== "undefined" &&
    window.location?.protocol === "http:" &&
    Boolean(window.location?.hostname);

  if (import.meta.env.DEV || isLocalHttp) {
    const hostname =
      typeof window !== "undefined" && window.location?.hostname
        ? window.location.hostname
        : "localhost";
    return `http://${hostname}:5000/api`;
  }

  return "";
}

const API_BASE_URL = resolveApiBaseUrl();
const TOKEN_STORAGE_KEY = "getfly_todo_token";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getToken() {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setToken(token) {
  sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(path, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    skipAuthRedirect = false,
  } = options;

  const token = getToken();
  const requestHeaders = { ...headers };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (token) {
    requestHeaders["Authorization"] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the server. Please check your connection and try again.",
      0
    );
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect) {
      clearToken();
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }

    const message =
      data?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return data;
}

export const authApi = {
  register({ name, email, password }) {
    return request("/auth/register", {
      method: "POST",
      body: { name, email, password },
      skipAuthRedirect: true,
    });
  },

  login({ email, password }) {
    return request("/auth/login", {
      method: "POST",
      body: { email, password },
      skipAuthRedirect: true,
    });
  },

  me() {
    return request("/auth/me", {
      method: "GET",
    });
  },

  logout() {
    return request("/auth/logout", {
      method: "POST",
      skipAuthRedirect: true,
    });
  },
};

export const tasksApi = {
  list({ status, priority, q } = {}) {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    if (q && q.trim()) params.set("q", q.trim());

    const queryString = params.toString();
    const path = queryString ? `/tasks?${queryString}` : "/tasks";
    return request(path, { method: "GET" });
  },

  get(id) {
    return request(`/tasks/${encodeURIComponent(id)}`, { method: "GET" });
  },

  create({ title, description, priority, dueDate }) {
    return request("/tasks", {
      method: "POST",
      body: { title, description, priority, dueDate },
    });
  },

  update(id, { title, description, priority, dueDate }) {
    return request(`/tasks/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { title, description, priority, dueDate },
    });
  },

  updateStatus(id, completed) {
    return request(`/tasks/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: { completed },
    });
  },

  remove(id) {
    return request(`/tasks/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};

export const profileApi = {
  get() {
    return request("/profile", { method: "GET" });
  },

  update({ name, email }) {
    return request("/profile", {
      method: "PATCH",
      body: { name, email },
    });
  },

  changePassword({ currentPassword, newPassword }) {
    return request("/profile/password", {
      method: "PUT",
      body: { currentPassword, newPassword },
      skipAuthRedirect: true,
    });
  },
};

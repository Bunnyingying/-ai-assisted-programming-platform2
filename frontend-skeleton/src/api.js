const TOKEN_KEY = 'ai-course-platform-token';
const USER_KEY = 'ai-course-platform-user';

function readStoredJson(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
    return;
  }
  localStorage.removeItem(TOKEN_KEY);
}

function setStoredUser(user) {
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return;
  }
  localStorage.removeItem(USER_KEY);
}

function getStoredUser() {
  return readStoredJson(USER_KEY);
}

function setSession(payload) {
  setToken(payload?.token || '');
  setStoredUser(payload?.user || null);
}

function clearSession() {
  setToken('');
  setStoredUser(null);
}

function buildRequestHeaders(headers = {}, includeAuth = true) {
  const result = new Headers(headers);
  const token = getToken();

  if (includeAuth && token && !result.has('Authorization')) {
    result.set('Authorization', `Bearer ${token}`);
  }

  return result;
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: buildRequestHeaders(options.headers, options.includeAuth !== false),
    credentials: 'same-origin'
  });

  let data = null;
  const text = await response.text();
  const contentType = response.headers.get('content-type') || '';
  if (text) {
    if (contentType.includes('text/html') || text.trimStart().startsWith('<!doctype')) {
      const error = new Error('后端接口未就绪，请先启动后端服务');
      error.status = response.status;
      throw error;
    }
    data = JSON.parse(text);
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearSession();
    }

    const error = new Error(data?.error || `Request failed: ${response.status}`);
    error.status = response.status;
    error.detail = data?.detail;
    throw error;
  }

  return data;
}

export const api = {
  getToken,
  getStoredUser,
  isAuthenticated: () => Boolean(getToken()),
  clearSession,
  register: async (body) => {
    const result = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
      includeAuth: false
    });
    setSession(result);
    return result;
  },
  login: async (body) => {
    const result = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
      includeAuth: false
    });
    setSession(result);
    return result;
  },
  logout: async () => {
    try {
      if (getToken()) {
        await request('/api/auth/logout', {
          method: 'POST'
        });
      }
    } finally {
      clearSession();
    }
  },
  getMe: async () => {
    const result = await request('/api/me');
    setStoredUser(result);
    return result;
  },
  listCourses: (params = {}) => request(`/api/courses?${new URLSearchParams(params).toString()}`),
  getCourseDetail: (courseId) => request(`/api/courses/${courseId}`),
  ensureCourseAssignment: (courseId) => request(`/api/courses/${courseId}/default-assignment`),
  getCourseTeachingActivity: (courseId) => request(`/api/courses/${courseId}/teaching-activity`),
  patchCourseResourceVisibility: (courseId, body) =>
    request(`/api/courses/${courseId}/resources/visibility`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' }
    }),
  getResourceDetail: (resourceId) => request(`/api/resources/${resourceId}`),
  getAssignmentDetail: (assignmentId) => request(`/api/assignments/${assignmentId}`),
  submitAssignment: (assignmentId, body, isFormData = false) =>
    request(`/api/assignments/${assignmentId}/submissions`, {
      method: 'POST',
      body: isFormData ? body : JSON.stringify(body),
      headers: isFormData ? {} : { 'Content-Type': 'application/json' }
    }),
  listMySubmissions: () => request('/api/me/submissions'),
  listMyDownloads: () => request('/api/me/downloads'),
  getAdminResourceAudit: () => request('/api/admin/resource-audit'),
  getAdminResourceAuditDetail: (resourceId) => request(`/api/admin/resource-audit/${resourceId}`),
  patchAdminResourceAudit: (resourceId, body) =>
    request(`/api/admin/resource-audit/${resourceId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' }
    }),
  patchAdminResourcesVisibility: (body) =>
    request('/api/admin/resources/visibility', {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' }
    }),
  downloadResource: (resourceId) =>
    request(`/api/resources/${resourceId}/download`, { method: 'POST' }),
  getResourceContentUrl: (resourceId) => `/api/resources/${resourceId}/content`,
  getResourcePreviewAssetUrl: (resourceId) =>
    `/api/resources/${resourceId}/preview/asset`
};

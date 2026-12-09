
const normalizeUrl = (url) => url.trim().replace(/\/+$/, "");

async function request(serverUrl, endpoint, options = {}) {
  const baseUrl = normalizeUrl(serverUrl);

  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data?.detail ||
      data?.message ||
      `Ошибка сервера: ${response.status}`;

    throw new Error(message);
  }

  return data;
}

export async function checkHealth(serverUrl) {
  return request(serverUrl, "/api/health");
}

export async function getQuizzes(serverUrl) {
  return request(serverUrl, "/api/quizzes");
}

export async function getQuestions(serverUrl, quizId) {
  return request(serverUrl, `/api/quizzes/${quizId}/questions`);
}

export async function submitAnswers(serverUrl, quizId, answers) {
  return request(serverUrl, `/api/quizzes/${quizId}/submit`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  });
}

export async function getAttempt(serverUrl, attemptId) {
  return request(serverUrl, `/api/attempts/${attemptId}`);
}

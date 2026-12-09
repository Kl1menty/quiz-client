
import { useEffect, useState } from "react";
import "./App.css";

const INITIAL_SERVER_URL =
  localStorage.getItem("quiz-api-url") || "http://localhost:8000";

async function apiRequest(serverUrl, endpoint, options = {}) {
  const response = await fetch(
    `${serverUrl.replace(/\/+$/, "")}${endpoint}`,
    {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.detail || data?.message || `Ошибка сервера: ${response.status}`
    );
  }

  return data;
}

function App() {
  // Адрес, который пользователь вводит в поле
  const [serverUrl, setServerUrl] = useState(INITIAL_SERVER_URL);

  // Адрес, с которым приложение уже работает
  const [activeServerUrl, setActiveServerUrl] =
    useState(INITIAL_SERVER_URL);

  // Счётчик для повторного подключения к тому же адресу
  const [connectionAttempt, setConnectionAttempt] = useState(0);

  const [connectionStatus, setConnectionStatus] = useState("loading");
  const [quizzes, setQuizzes] = useState([]);

  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);

  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");

  const [attemptId, setAttemptId] = useState("");
  const [savedAttempt, setSavedAttempt] = useState(null);

  // Первоначальное подключение и загрузка списка викторин
  useEffect(() => {
    let ignore = false;

    async function loadInitialData() {
      try {
        await apiRequest(activeServerUrl, "/api/health");

        const data = await apiRequest(
          activeServerUrl,
          "/api/quizzes"
        );

        if (ignore) return;

        setQuizzes(data);
        setConnectionStatus("connected");
        setError("");
      } catch (err) {
        if (ignore) return;

        setConnectionStatus("disconnected");
        setQuizzes([]);
        setError(err.message);
      }
    }

    loadInitialData();

    return () => {
      ignore = true;
    };
  }, [activeServerUrl, connectionAttempt]);

  // Сохранение адреса и запуск подключения
  function handleConnect() {
    const normalizedUrl = serverUrl.trim().replace(/\/+$/, "");

    if (!normalizedUrl) {
      setError("Введите адрес сервера.");
      return;
    }

    try {
      const parsedUrl = new URL(normalizedUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Недопустимый протокол.");
      }
    } catch {
      setError("Введите корректный адрес, например http://localhost:8000.");
      return;
    }

    localStorage.setItem("quiz-api-url", normalizedUrl);

    setServerUrl(normalizedUrl);
    setConnectionStatus("loading");
    setError("");
    setQuizzes([]);

    // Изменение адреса или счётчика запускает useEffect заново
    setActiveServerUrl(normalizedUrl);
    setConnectionAttempt((previous) => previous + 1);
  }

  // Открытие выбранной викторины
  async function handleSelectQuiz(quiz) {
    setSelectedQuiz(quiz);
    setQuestions([]);
    setAnswers({});
    setResult(null);
    setSavedAttempt(null);
    setError("");
    setLoadingQuestions(true);

    try {
      const data = await apiRequest(
        activeServerUrl,
        `/api/quizzes/${quiz.id}/questions`
      );

      setQuestions(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingQuestions(false);
    }
  }

  // Выбор ответа на вопрос
  function handleAnswerChange(questionId, optionIndex) {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: optionIndex,
    }));
  }

  // Отправка ответов на Backend
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const unanswered = questions.some(
      (question) => answers[question.id] === undefined
    );

    if (unanswered) {
      setError("Ответьте на все вопросы перед отправкой.");
      return;
    }

    const preparedAnswers = questions.map((question) => ({
      question_id: question.id,
      selected_option: answers[question.id],
    }));

    setSubmitting(true);

    try {
      const data = await apiRequest(
        activeServerUrl,
        `/api/quizzes/${selectedQuiz.id}/submit`,
        {
          method: "POST",
          body: JSON.stringify({
            answers: preparedAnswers,
          }),
        }
      );

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // Возврат к каталогу викторин
  function handleBackToQuizzes() {
    setSelectedQuiz(null);
    setQuestions([]);
    setAnswers({});
    setResult(null);
    setError("");
  }

  // Поиск сохранённой попытки
  async function handleFindAttempt(event) {
    event.preventDefault();
    setError("");
    setSavedAttempt(null);

    if (!attemptId.trim()) {
      setError("Введите ID попытки.");
      return;
    }

    try {
      const data = await apiRequest(
        activeServerUrl,
        `/api/attempts/${encodeURIComponent(attemptId.trim())}`
      );

      setSavedAttempt(data);
    } catch (err) {
      setError(err.message);
    }
  }

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">Q</span>
            <span>Quiz Constructor</span>
          </div>

          <span className="header-label">
            Конструктор викторин
          </span>
        </div>
      </header>

      <main className="container">
        <section className="welcome">
          <p className="eyebrow">ПРОВЕРЬ СВОИ ЗНАНИЯ</p>

          <h1>Время пройти викторину</h1>

          <p className="welcome-text">
            Выбирай тест, отвечай на вопросы и проверяй свой результат.
          </p>
        </section>

        {/* Подключение к серверу */}
        <section className="server-panel">
          <div className="panel-heading">
            <div>
              <h2>Подключение к серверу</h2>
              <p>Укажи адрес Backend API</p>
            </div>

            <span className={`status status-${connectionStatus}`}>
              {connectionStatus === "connected" && "Подключено"}
              {connectionStatus === "disconnected" && "Нет соединения"}
              {connectionStatus === "loading" && "Проверка..."}
            </span>
          </div>

          <div className="server-controls">
            <input
              type="url"
              value={serverUrl}
              onChange={(event) => setServerUrl(event.target.value)}
              placeholder="http://localhost:8000"
              aria-label="Адрес сервера"
            />

            <button
              onClick={handleConnect}
              disabled={connectionStatus === "loading"}
            >
              Сохранить и подключиться
            </button>
          </div>
        </section>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        {/* Каталог викторин */}
        {!selectedQuiz && (
          <>
            <section className="section-heading">
              <div>
                <p className="eyebrow">КАТАЛОГ</p>
                <h2>Доступные викторины</h2>
              </div>

              <span className="count">
                {quizzes.length} шт.
              </span>
            </section>

            {connectionStatus === "loading" && (
              <div className="empty-state">
                Подключаемся к серверу...
              </div>
            )}

            {connectionStatus === "disconnected" && (
              <div className="empty-state">
                Не удалось загрузить викторины.
                Проверь адрес сервера и его доступность.
              </div>
            )}

            {connectionStatus === "connected" &&
              quizzes.length === 0 && (
                <div className="empty-state">
                  На сервере пока нет доступных викторин.
                </div>
              )}

            <div className="quiz-grid">
              {quizzes.map((quiz) => (
                <article className="quiz-card" key={quiz.id}>
                  <div className="quiz-card-icon">✦</div>

                  <h3>{quiz.title}</h3>

                  <p>
                    {quiz.description || "Проверь свои знания!"}
                  </p>

                  <button
                    onClick={() => handleSelectQuiz(quiz)}
                  >
                    Начать викторину
                    <span>→</span>
                  </button>
                </article>
              ))}
            </div>

            {/* Поиск прошлой попытки */}
            <section className="attempt-panel">
              <div>
                <p className="eyebrow">ИСТОРИЯ</p>

                <h2>Найти прошлый результат</h2>

                <p>
                  Введи ID попытки, чтобы посмотреть сохранённый результат.
                </p>
              </div>

              <form
                onSubmit={handleFindAttempt}
                className="attempt-form"
              >
                <input
                  type="number"
                  min="1"
                  value={attemptId}
                  onChange={(event) => setAttemptId(event.target.value)}
                  placeholder="ID попытки"
                  aria-label="ID попытки"
                />

                <button type="submit">Найти</button>
              </form>

              {savedAttempt && (
                <div className="saved-result">
                  <strong>
                    Результат попытки #{savedAttempt.attempt_id}
                  </strong>

                  <span>
                    {savedAttempt.score} из {savedAttempt.total} —{" "}
                    {savedAttempt.percentage}%
                  </span>
                </div>
              )}
            </section>
          </>
        )}

        {/* Прохождение викторины */}
        {selectedQuiz && (
          <section className="quiz-section">
            <button
              className="back-button"
              onClick={handleBackToQuizzes}
            >
              ← Все викторины
            </button>

            <div className="quiz-title">
              <p className="eyebrow">ВИКТОРИНА</p>

              <h2>{selectedQuiz.title}</h2>

              <p>{selectedQuiz.description}</p>
            </div>

            {loadingQuestions && (
              <div className="empty-state">
                Загружаем вопросы...
              </div>
            )}

            {!loadingQuestions &&
              questions.length > 0 &&
              !result && (
                <form onSubmit={handleSubmit}>
                  <div className="progress-info">
                    <span>
                      Отвечено: {answeredCount} из {questions.length}
                    </span>

                    <span>
                      {Math.round(
                        (answeredCount / questions.length) * 100
                      )}
                      %
                    </span>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${
                          (answeredCount / questions.length) * 100
                        }%`,
                      }}
                    />
                  </div>

                  {questions.map((question, questionIndex) => (
                    <article
                      className="question-card"
                      key={question.id}
                    >
                      <p className="question-number">
                        ВОПРОС {questionIndex + 1} ИЗ {questions.length}
                      </p>

                      <h3>{question.text}</h3>

                      <div className="options-list">
                        {question.options.map(
                          (option, optionIndex) => (
                            <label
                              className={`option ${
                                answers[question.id] === optionIndex
                                  ? "option-selected"
                                  : ""
                              }`}
                              key={optionIndex}
                            >
                              <input
                                type="radio"
                                name={`question-${question.id}`}
                                value={optionIndex}
                                checked={
                                  answers[question.id] === optionIndex
                                }
                                onChange={() =>
                                  handleAnswerChange(
                                    question.id,
                                    optionIndex
                                  )
                                }
                              />

                              <span className="option-marker">
                                {String.fromCharCode(65 + optionIndex)}
                              </span>

                              <span>{option}</span>
                            </label>
                          )
                        )}
                      </div>
                    </article>
                  ))}

                  <button
                    className="submit-button"
                    type="submit"
                    disabled={submitting}
                  >
                    {submitting
                      ? "Проверяем ответы..."
                      : "Завершить викторину"}
                  </button>
                </form>
              )}

            {/* Результат прохождения */}
            {result && (
              <div className="result-card">
                <div className="result-icon">✓</div>

                <p className="eyebrow">
                  ВИКТОРИНА ЗАВЕРШЕНА
                </p>

                <h2>Твой результат</h2>

                <div className="result-score">
                  {result.score}
                  <span> / {result.total}</span>
                </div>

                <div className="result-percentage">
                  {result.percentage}%
                </div>

                <p className="result-description">
                  Правильных ответов: {result.score} из {result.total}.
                </p>

                <p className="attempt-number">
                  Номер попытки: #{result.attempt_id}
                </p>

                <button onClick={handleBackToQuizzes}>
                  Вернуться к викторинам
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <p>Quiz Constructor · Учебный DevOps-проект</p>
      </footer>
    </div>
  );
}

export default App;

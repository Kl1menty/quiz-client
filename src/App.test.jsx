
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data
  };
}

describe("Quiz Constructor", () => {
  beforeEach(() => {
    localStorage.clear();

    globalThis.fetch = vi.fn(async (url) => {
      if (url.endsWith("/api/health")) {
        return jsonResponse({ status: "ok" });
      }

      if (url.endsWith("/api/quizzes")) {
        return jsonResponse([
          {
            id: 1,
            title: "Основы DevOps",
            description: "Проверка знаний DevOps"
          }
        ]);
      }

      if (url.endsWith("/api/quizzes/1/questions")) {
        return jsonResponse([
          {
            id: 101,
            text: "Что означает CI?",
            options: [
              "Docker",
              "Continuous Integration",
              "PostgreSQL",
              "React"
            ]
          }
        ]);
      }

      if (url.endsWith("/api/quizzes/1/submit")) {
        return jsonResponse({
          attempt_id: 15,
          score: 1,
          total: 1,
          percentage: 100
        });
      }

      if (url.endsWith("/api/attempts/42")) {
        return jsonResponse({
          attempt_id: 42,
          score: 4,
          total: 5,
          percentage: 80
        });
      }

      return jsonResponse({ detail: "Not found" }, 404);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("подключается к серверу и загружает викторины", async () => {
    render(<App />);

    expect(
      await screen.findByText("Основы DevOps")
    ).toBeInTheDocument();

    expect(screen.getByText("Подключено")).toBeInTheDocument();

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "http://localhost:8000/api/health",
      expect.any(Object)
    );
  });

  it("позволяет пройти викторину и получить результат", async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(
      await screen.findByRole("button", {
        name: /Начать викторину/
      })
    );

    expect(
      await screen.findByText("Что означает CI?")
    ).toBeInTheDocument();

    await user.click(
      screen.getByText("Continuous Integration")
    );


    await user.click(
      screen.getByRole("button", {
        name: "Завершить викторину"
      })
    );

    expect(
      await screen.findByText("ВИКТОРИНА ЗАВЕРШЕНА")
    ).toBeInTheDocument();

    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("Номер попытки: #15")).toBeInTheDocument();
  });

  it("не отправляет викторину без ответов", async () => {
    const user = userEvent.setup();

    render(<App />);

    await user.click(
      await screen.findByRole("button", {
        name: /Начать викторину/
      })
    );

    await screen.findByText("Что означает CI?");

    await user.click(
      screen.getByRole("button", {
        name: "Завершить викторину"
      })
    );

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent("Ответьте на все вопросы перед отправкой.");

    expect(
      globalThis.fetch
    ).not.toHaveBeenCalledWith(
      expect.stringContaining("/submit"),
      expect.anything()
    );
  });

  it("находит сохранённую попытку по ID", async () => {
    const user = userEvent.setup();

    render(<App />);

    const input = screen.getByLabelText("ID попытки");

    await user.type(input, "42");

    await user.click(
      screen.getByRole("button", {
        name: "Найти"
      })
    );


    expect(
      await screen.findByText("Результат попытки #42")
    ).toBeInTheDocument();

    expect(screen.getByText("4 из 5 — 80%")).toBeInTheDocument();
  });
});

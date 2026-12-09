# Quiz Client

Веб-приложение для прохождения викторин. Позволяет подключаться к Backend API, просматривать доступные викторины, отвечать на вопросы и получать результаты.

## Технологии

- React
- JavaScript
- Vite
- Vitest
- React Testing Library
- ESLint

## Возможности

- Подключение к Backend API по указанному адресу.
- Сохранение адреса сервера в localStorage.
- Просмотр списка доступных викторин.
- Прохождение викторин с выбором ответов.
- Отправка ответов на сервер.
- Просмотр результата и количества правильных ответов.
- Получение результата предыдущей попытки по её ID.

## Запуск frontend

Требуется установленный Node.js и npm.

Клонирование репозитория:

```bash
git clone https://github.com/Kl1menty/quiz-client.git
cd quiz-client
```

Установка зависимостей:

```bash
npm install
```

Запуск в режиме разработки:

```bash
npm run dev
```

После запуска приложение будет доступно по адресу, указанному Vite в терминале (обычно http://localhost:5173).

## Проверки

Проверка кода:

```bash
npm run lint
```

Запуск тестов:

```bash
npm run test:run
```

Сборка приложения:

```bash
npm run build
```

## Backend

Для работы приложения необходим Backend API.

Docker-образ backend:

```text
ghcr.io/kl1menty/quiz-server:latest
```

Для запуска backend необходимо использовать репозиторий:

https://github.com/Kl1menty/quiz-server

В нём необходимо настроить файл `.env` на основе `.env.example`, после чего выполнить:

```bash
docker compose up -d
```

Backend API по умолчанию доступен по адресу:

```text
http://localhost:8000
```

Адрес backend можно изменить непосредственно в интерфейсе приложения. Он сохраняется в localStorage браузера.

## Публикация

Frontend автоматически публикуется на GitHub Pages после успешного выполнения GitHub Actions при отправке изменений в ветку `main`.

Ссылка на приложение:

https://Kl1menty.github.io/quiz-client/

## GitHub Actions

При создании Pull Request и отправке изменений в `main` выполняются:

- ESLint;
- автоматические тесты;
- сборка frontend.

При отправке изменений в `main` дополнительно выполняется публикация на GitHub Pages.

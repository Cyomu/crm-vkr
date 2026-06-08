# CRM — Руководство по запуску

## Стек технологий

- **Backend**: NestJS, Prisma ORM, PostgreSQL, JWT-аутентификация
- **Frontend**: TypeScript, Vite

## Требования

- [Node.js](https://nodejs.org/) v18+
- [PostgreSQL](https://www.postgresql.org/)
- npm

---

## Структура репозитория

```
crm-vkr/
├── crm/            # Backend (NestJS, порт 3000)
└── crm-frontend/   # Frontend (Vite, порт 5173)
```

---

## 1. База данных

Создайте базу данных PostgreSQL:

```sql
CREATE DATABASE "CRM";
```

---

## 2. Backend (`crm/`)

### 2.1. Переменные окружения

Файл `.env` **не хранится в репозитории** (находится в `.gitignore`). Создайте его вручную в папке `crm/`:

```env
DATABASE_URL="postgresql://<пользователь>:<пароль>@localhost:5432/CRM?schema=public"
JWT_SECRET=ваш_секретный_ключ
```

Пример для стандартной локальной установки PostgreSQL:

```env
DATABASE_URL="postgresql://postgres:0000@localhost:5432/CRM?schema=public"
JWT_SECRET=my_secret_key
```

### 2.2. Установка зависимостей

```bash
cd crm
npm install
```

### 2.3. Применение миграций и генерация Prisma-клиента

```bash
npx prisma migrate deploy
npx prisma generate
```

### 2.4. Запуск в режиме разработки

```bash
npm run start:dev
```

Backend будет доступен на `http://localhost:3000`.

---

## 3. Frontend (`crm-frontend/`)

### 3.1. Установка зависимостей

```bash
cd crm-frontend
npm install
```

### 3.2. Запуск в режиме разработки

```bash
npm run dev
```

Frontend будет доступен на `http://localhost:5173`.

> Запросы к `/api/*` автоматически проксируются на backend (`http://localhost:3000`). Backend должен быть запущен до открытия приложения в браузере.

---

## 4. Порядок запуска

1. Запустить PostgreSQL
2. Перейти в `crm/`, создать `.env`, выполнить миграции
3. Запустить backend: `npm run start:dev`
4. В новом терминале перейти в `crm-frontend/`, запустить frontend: `npm run dev`
5. Открыть `http://localhost:5173` в браузере

---

## 5. Сборка для продакшена

**Backend:**
```bash
cd crm
npm run build
npm run start:prod
```

**Frontend:**
```bash
cd crm-frontend
npm run build
```

Собранные файлы frontend будут в папке `crm-frontend/dist/`.

const http = require("http");
const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "db",
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.POSTGRES_USER || "postgres",
  password: process.env.POSTGRES_PASSWORD || "postgres",
  database: process.env.POSTGRES_DB || "mydb",
});

async function connectWithRetry(retries = 10, delayMs = 2000) {
  for (let i = 1; i <= retries; i++) {
    try {
      await pool.query("SELECT 1");
      console.log("Успішне з'єднання з PostgreSQL!");
      return;
    } catch (err) {
      console.log(`Спроба ${i}/${retries}: база ще не готова, чекаємо...`);
      await new Promise((res) => setTimeout(res, delayMs));
    }
  }
  throw new Error("Не вдалося підключитися до PostgreSQL");
}

const server = http.createServer(async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS now");
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`App is running! DB time: ${result.rows[0].now}\n`);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`DB error: ${err.message}\n`);
  }
});

(async () => {
  await connectWithRetry();
  server.listen(3000, () => {
    console.log("Сервер запущено на порту 3000");
  });
})();

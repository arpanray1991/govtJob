# XAMPP / phpMyAdmin setup

1. Start Apache and MySQL in the XAMPP Control Panel.
2. Open `http://localhost/phpmyadmin`.
3. The app automatically creates the `examforge` database and tables on first startup.
4. Use the values in `.env.local`:

```text
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_DATABASE=examforge
MYSQL_USER=root
MYSQL_PASSWORD=
AUTH_SECRET=<long-random-secret>
```

After opening the app once to create the tables, run `npm run seed:practice`
to add 10 levels of 20 questions each to both SSC CGL and IBPS PO. The
script preserves the original first-level questions and is safe to rerun.
It refuses to modify a first level with existing attempts or overwrite
independently created levels.

For a production setup, create a dedicated MySQL user instead of using `root`,
grant it access only to `examforge`, and set `AUTH_SECRET` to a random value.

The first account registered through the app is automatically granted
administrator access. Later accounts are regular users.

phpMyAdmin is the database administrator UI; it is not an application API.
This Next.js app connects directly to MySQL/XAMPP through `mysql2`.

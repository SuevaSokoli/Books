-- Runs once, when the Postgres volume is first created: a separate database for the tests,
-- so `npm test` never touches the real class data.
CREATE DATABASE lexojme_test;

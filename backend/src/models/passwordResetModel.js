import pool from "../config/db.js";

export async function createPasswordResetsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash VARCHAR(64) NOT NULL UNIQUE,
      expires_at TIMESTAMP NOT NULL,
      used_at TIMESTAMP,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
}

export async function createResetToken(userId, tokenHash, minutes = 30) {
  await pool.query("DELETE FROM password_resets WHERE user_id = $1", [userId]);
  await pool.query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + make_interval(mins => $3))`,
    [userId, tokenHash, minutes],
  );
}

export async function consumeToken(tokenHash, passwordHash) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT id, user_id
       FROM password_resets
       WHERE token_hash = $1
         AND used_at IS NULL
         AND expires_at > NOW()
       FOR UPDATE`,
      [tokenHash],
    );
    if (rows.length === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    const reset = rows[0];
    await client.query("UPDATE password_resets SET used_at = NOW() WHERE id = $1", [
      reset.id,
    ]);
    const userResult = await client.query(
      `UPDATE users
       SET password_hash = $1, reset_code = NULL, reset_expires_at = NULL
       WHERE id = $2
       RETURNING id, email`,
      [passwordHash, reset.user_id],
    );
    await client.query("COMMIT");
    return userResult.rows[0] ?? null;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

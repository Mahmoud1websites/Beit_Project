import { pool } from "../../config/db.js"; // importing db.ts also loads .env
import * as userRepository from "../../repositories/user.repository.js";
import { hashPassword } from "../../utils/hash.js";
import { passwordRule } from "../../validators/auth.validator.js";

async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME?.trim() || "Beit Admin";

  if (!email || !password) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in your .env file first.");
    process.exitCode = 1;
    return;
  }

  // The admin password must follow the same rules as every other password
  const check = passwordRule.safeParse(password);
  if (!check.success) {
    console.error("ADMIN_PASSWORD is too weak:");
    for (const issue of check.error.issues) console.error(" -", issue.message);
    process.exitCode = 1;
    return;
  }

  // Safe to run twice, but never treat another role as a seeded admin.
  const existing = await userRepository.findByEmail(email);
  if (existing) {
    if (existing.role !== "admin") {
      console.error(
        `Cannot seed admin: ${email} is already registered as ${existing.role}.`
      );
      process.exitCode = 1;
      return;
    }

    console.log(`Admin already exists: ${email}`);
    return;
  }

  await userRepository.createUser({
    full_name: fullName,
    email,
    password_hash: await hashPassword(password),
    phone: null,
    role: "admin",
    landlord_id: null,
    is_verified: true,
  });

  console.log(`Admin created: ${email}`);
}

seedAdmin()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end()); // close the connection so the script can exit
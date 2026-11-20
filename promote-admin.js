/**
 * promote-admin.js
 *
 * Promotes an existing user account to the Admin role.
 * Usage: node promote-admin.js <email>
 *
 * Example:
 *   node promote-admin.js admin@example.com
 *
 * Only run this script from a trusted machine with direct database access.
 * Never expose this script to untrusted users or automated pipelines.
 */

require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./src/models/User");

async function promoteAdmin() {
  const email = process.argv[2];

  if (!email || !email.includes("@")) {
    console.error(
      "Usage: node promote-admin.js <email>\n" +
      "Example: node promote-admin.js admin@example.com"
    );
    process.exitCode = 1;
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from .env");
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      throw new Error(`No account found for: ${normalizedEmail}`);
    }

    if (!user.isActive) {
      throw new Error(
        `Account ${normalizedEmail} is disabled. Reactivate it first.`
      );
    }

    if (user.role === "Admin") {
      console.log(`${normalizedEmail} already has the Admin role. No changes made.`);
      return;
    }

    const previousRole = user.role;
    user.role = "Admin";
    await user.save();

    console.log(`SUCCESS: ${normalizedEmail} promoted from ${previousRole} → Admin.`);
    console.log("Account ID:", user._id.toString());
  } catch (error) {
    console.error("Promotion failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

promoteAdmin();

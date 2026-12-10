import { MongoClient, MongoServerError } from "mongodb";

const databaseName = process.env.MONGODB_DB_NAME;
const uri = process.env.MONGODB_URI;
const [expectedDatabase, mode, ...extraArguments] = process.argv.slice(2);

if (!uri || !databaseName || expectedDatabase !== databaseName ||
  (mode !== undefined && mode !== "--apply") || extraArguments.length) {
  console.error("Set MONGODB_URI and MONGODB_DB_NAME, then pass the exact database name and optionally --apply.");
  process.exit(1);
}

const client = new MongoClient(uri);
const memberships = client.db(databaseName).collection("memberships");
const legacyAdmins = { role: { $in: ["bride", "groom"] } };
const legacyManagers = { role: "organizer" };

try {
  if (mode !== "--apply") {
    const [admins, managers] = await Promise.all([
      memberships.countDocuments(legacyAdmins),
      memberships.countDocuments(legacyManagers),
    ]);
    console.log(JSON.stringify({ mode: "preview", database: databaseName, admins, managers }));
  } else {
    const admins = await memberships.updateMany(legacyAdmins, { $set: { role: "admin" } });
    const managers = await memberships.updateMany(legacyManagers, { $set: { role: "manager" } });
    try {
      await memberships.dropIndex("one_active_member_per_admin_slot");
    } catch (error) {
      if (!(error instanceof MongoServerError && [26, 27].includes(error.code))) throw error;
    }
    console.log(JSON.stringify({
      mode: "apply",
      database: databaseName,
      admins: admins.modifiedCount,
      managers: managers.modifiedCount,
    }));
  }
} catch {
  console.error("Wedding role migration failed. Check the database connection and permissions. The migration can be retried.");
  process.exitCode = 1;
} finally {
  await client.close();
}

require('dotenv').config();

const mongoose = require('mongoose');
const Workspace = require('./models/Workspace');
const Drone = require('./models/Drone');

async function migrateDrones() {
  const workspaceId = process.env.MIGRATION_WORKSPACE_ID;
  if (!process.env.MONGODB_URI) throw new Error('Missing MONGODB_URI.');
  if (!mongoose.isValidObjectId(workspaceId)) {
    throw new Error('Set MIGRATION_WORKSPACE_ID to an existing workspace ID.');
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  const workspace = await Workspace.findById(workspaceId).select('_id name');
  if (!workspace) throw new Error('The requested workspace was not found.');

  const filter = {
    $or: [
      { workspaceId: { $exists: false } },
      { workspaceId: null }
    ]
  };
  const matchingCount = await Drone.countDocuments(filter);
  console.log(`Workspace selected: ${workspace.name} (${workspace._id})`);
  console.log(`Legacy drones without a workspace: ${matchingCount}`);

  try {
    const indexes = await Drone.collection.indexes();
    const legacyIndex = indexes.find((index) =>
      index.unique && index.key?.serialNumber === 1 && !index.key?.workspaceId
    );
    if (legacyIndex) {
      console.warn(`A global serial-number unique index remains (${legacyIndex.name}). It was not changed.`);
    }
  } catch (error) {
    console.warn('Could not inspect existing drone indexes:', error.message);
  }

  if (!process.argv.includes('--apply')) {
    console.log('Dry run only. Review the workspace and rerun with --apply to assign these records.');
    return;
  }

  const result = await Drone.updateMany(filter, { $set: { workspaceId: workspace._id } });
  console.log(`Migration applied. Drones assigned: ${result.modifiedCount}.`);
}

migrateDrones()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });

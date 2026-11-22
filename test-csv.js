import csvParser from 'csv-parser';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🧪 Testing CSV Loading...\n');

function loadOrganizations() {
  return new Promise((resolve, reject) => {
    const results = [];
    const csvPath = path.join(__dirname, 'data', 'organizations.csv');

    console.log(`📂 Reading CSV from: ${csvPath}`);

    fs.createReadStream(csvPath)
      .pipe(csvParser({
        mapHeaders: ({ header }) => header.trim(),
        mapValues: ({ value }) => value.trim()
      }))
      .on('data', (row) => {
        results.push(row);
      })
      .on('end', () => {
        resolve(results);
      })
      .on('error', (error) => {
        reject(error);
      });
  });
}

// Run test
loadOrganizations()
  .then(orgs => {
    console.log(`✅ Successfully loaded ${orgs.length} organizations\n`);
    
    // Validate expected count
    if (orgs.length !== 6) {
      console.error(`❌ ERROR: Expected 6 organizations, got ${orgs.length}`);
      process.exit(1);
    }

    // Display each organization
    orgs.forEach((org, index) => {
      console.log(`${index + 1}. ${org.name}`);
      console.log(`   Accepts: ${org.accepts}`);
      console.log(`   Does NOT accept: ${org.does_not_accept}`);
      console.log(`   Offers pickup: ${org.offers_pickup}`);
      console.log(`   Pickup rules: ${org.pickup_rules || 'N/A'}`);
      console.log(`   Drop-off: ${org.drop_off_address}`);
      console.log(`   Contact: ${org.contact}`);
      console.log('');
    });

    // Validate required fields
    const requiredFields = ['name', 'accepts', 'does_not_accept', 'offers_pickup', 'drop_off_address', 'contact'];
    let hasErrors = false;

    orgs.forEach((org, index) => {
      requiredFields.forEach(field => {
        if (!org[field]) {
          console.error(`❌ ERROR: Organization ${index + 1} missing field: ${field}`);
          hasErrors = true;
        }
      });
    });

    if (hasErrors) {
      process.exit(1);
    }

    // Validate pickup organizations
    const pickupOrgs = orgs.filter(org => org.offers_pickup === 'yes');
    console.log(`\n📦 Organizations offering pickup: ${pickupOrgs.length}`);
    pickupOrgs.forEach(org => {
      console.log(`   - ${org.name}: ${org.pickup_rules || 'No specific rules'}`);
    });

    // Validate drop-off only organizations
    const dropoffOrgs = orgs.filter(org => org.offers_pickup === 'no');
    console.log(`\n🚗 Drop-off only organizations: ${dropoffOrgs.length}`);
    dropoffOrgs.forEach(org => {
      console.log(`   - ${org.name} at ${org.drop_off_address}`);
    });

    console.log('\n✅ All tests passed!');
  })
  .catch(error => {
    console.error('❌ Failed to load CSV:', error);
    process.exit(1);
  });

// Local test data only. Stop the server first; this is destructive.
if (!process.argv.includes('--confirm')) { console.error('PERINGATAN: seluruh data akan dihapus. Gunakan hanya pada database latihan. Hentikan server, backup data, lalu npm run reset -- --confirm'); process.exit(1); }
require('./db').seed();
console.log('Database latihan dikembalikan ke kondisi awal.');

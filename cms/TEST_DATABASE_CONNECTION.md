# 🔍 Test Koneksi Database PostgreSQL

## Quick Test via Node.js

Buat file test sederhana untuk verifikasi koneksi database:

### Step 1: Buat Test Script

File: `cms/test-db.js`

```javascript
const { Client } = require('pg');
require('dotenv').config();

async function testConnection() {
  const client = new Client({
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
    database: process.env.DATABASE_NAME || 'al_mukhlis_cms',
    user: process.env.DATABASE_USERNAME || 'strapi',
    password: process.env.DATABASE_PASSWORD,
  });

  try {
    console.log('🔄 Mencoba koneksi ke PostgreSQL...');
    console.log(`Host: ${client.host}`);
    console.log(`Port: ${client.port}`);
    console.log(`Database: ${client.database}`);
    console.log(`User: ${client.user}`);
    console.log('');

    await client.connect();
    console.log('✅ Koneksi berhasil!');
    
    // Test query
    const result = await client.query('SELECT version()');
    console.log('📊 PostgreSQL Version:');
    console.log(result.rows[0].version);
    
    await client.end();
    console.log('✅ Test selesai!');
  } catch (error) {
    console.error('❌ Koneksi gagal!');
    console.error('Error:', error.message);
    
    if (error.code) {
      console.error('Error Code:', error.code);
    }
    
    console.log('');
    console.log('💡 Troubleshooting:');
    
    if (error.code === 'ECONNREFUSED') {
      console.log('- PostgreSQL server tidak running');
      console.log('- Cek apakah PostgreSQL sudah di-start');
      console.log('- Pastikan port 5432 tidak diblok firewall');
    } else if (error.code === '28P01') {
      console.log('- Password salah');
      console.log('- Cek file .env untuk DATABASE_PASSWORD');
    } else if (error.code === '3D000') {
      console.log('- Database tidak ditemukan');
      console.log('- Buat database di PgAdmin atau psql:');
      console.log('  CREATE DATABASE al_mukhlis_cms;');
    } else if (error.code === '28000') {
      console.log('- User tidak punya akses');
      console.log('- Grant privilege ke user:');
      console.log('  GRANT ALL PRIVILEGES ON DATABASE al_mukhlis_cms TO strapi;');
    }
    
    process.exit(1);
  }
}

testConnection();
```

### Step 2: Jalankan Test

```cmd
cd cms
node test-db.js
```

### Expected Output (Success)

```
🔄 Mencoba koneksi ke PostgreSQL...
Host: localhost
Port: 5432
Database: al_mukhlis_cms
User: strapi

✅ Koneksi berhasil!
📊 PostgreSQL Version:
PostgreSQL 16.x on x86_64-pc-windows-msvc, compiled by Visual C++ ...
✅ Test selesai!
```

---

## Setup Database via PgAdmin

### Step 1: Buat Database

1. Buka **PgAdmin**
2. Connect ke PostgreSQL server
3. Klik kanan **Databases** → **Create** → **Database**
4. Isi:
   - **Database**: `al_mukhlis_cms`
   - **Owner**: `postgres` (atau user yang Anda gunakan)
5. Klik **Save**

### Step 2: Buat User Strapi (Optional)

Jika user `strapi` belum ada:

1. Klik kanan **Login/Group Roles** → **Create** → **Login/Group Role**
2. Tab **General**:
   - **Name**: `strapi`
3. Tab **Definition**:
   - **Password**: value of `DATABASE_PASSWORD` in `cms/.env`
4. Tab **Privileges**:
   - ✅ Can login
   - ✅ Create databases
5. Klik **Save**

### Step 3: Grant Access ke Database

1. Klik kanan database `al_mukhlis_cms` → **Properties**
2. Tab **Security**
3. Add user `strapi` dengan privileges:
   - ✅ Connect
   - ✅ Create
   - ✅ Temporary
4. Klik **Save**

### Step 4: Verify via Query Tool

1. Klik database `al_mukhlis_cms`
2. Klik **Query Tool**
3. Run query:

```sql
-- Cek versi PostgreSQL
SELECT version();

-- Cek current user
SELECT current_user;

-- Cek databases
SELECT datname FROM pg_database;

-- Cek schemas
SELECT schema_name FROM information_schema.schemata;
```

Jika semua query berhasil, database ready! ✅

---

## Setup Database via Command Line (Alternative)

### Via psql

```cmd
# Login sebagai postgres
psql -U postgres

# Buat database
CREATE DATABASE al_mukhlis_cms;

# Buat user
CREATE USER strapi WITH PASSWORD 'replace-with-a-unique-local-password';

# Grant privileges
GRANT ALL PRIVILEGES ON DATABASE al_mukhlis_cms TO strapi;

# Connect ke database
\c al_mukhlis_cms

# Grant schema privileges
GRANT ALL ON SCHEMA public TO strapi;

# Exit
\q
```

### Test Connection

```cmd
# Test login as strapi user
psql -U strapi -d al_mukhlis_cms -h localhost

# Jika berhasil login, koneksi OK!
```

---

## Common Issues

### 1. PostgreSQL Tidak Running

**Error**: `ECONNREFUSED` atau `could not connect to server`

**Solusi**:
- Windows: Buka **Services** → Start **postgresql-x64-16**
- Atau: Start via PgAdmin → Servers → Right click → Connect

### 2. Password Salah

**Error**: `password authentication failed`

**Solusi**:
1. Reset password via PgAdmin:
   - Login/Group Roles → strapi → Right click → Properties
   - Tab Definition → Change password
2. Update `.env` file dengan password yang baru

### 3. Database Tidak Ditemukan

**Error**: `database "al_mukhlis_cms" does not exist`

**Solusi**:
- Buat database via PgAdmin (Step 1 di atas)
- Atau via psql: `CREATE DATABASE al_mukhlis_cms;`

### 4. Permission Denied

**Error**: `permission denied for schema public`

**Solusi**:
```sql
-- Login sebagai postgres
psql -U postgres -d al_mukhlis_cms

-- Grant permissions
GRANT ALL ON SCHEMA public TO strapi;
GRANT ALL ON ALL TABLES IN SCHEMA public TO strapi;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO strapi;
```

---

## 🎯 Next Steps

Setelah database ready:

1. **Test koneksi** dengan script di atas
2. **Jalankan CMS**: `npm run dev` di folder `cms/`
3. **Strapi akan otomatis**:
   - Create tables
   - Run migrations
   - Setup schema

**Pertama kali start**:
- Strapi akan create ~50 tables
- Proses bisa 30-60 detik
- Check di PgAdmin: Tables harus muncul di schema `public`

---

✅ Database siap untuk Strapi CMS!

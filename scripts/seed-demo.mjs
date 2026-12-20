// Local demo only: refuses existing accounts and requires a dedicated database name.
import { execFileSync } from 'node:child_process';
const db = process.env.KRUSHI_DEMO_DATABASE;
if (!db || !/^krushisetu_demo_[a-z0-9_]{1,30}$/.test(db)) throw new Error('Set KRUSHI_DEMO_DATABASE to a fresh, isolated database named krushisetu_demo_*.');
const sql = `
BEGIN;
LOCK TABLE accounts IN EXCLUSIVE MODE;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM accounts) THEN RAISE EXCEPTION 'Demo seed refuses a database with existing accounts'; END IF;
  IF NOT EXISTS (SELECT 1 FROM flyway_schema_history WHERE version = '6' AND success) THEN RAISE EXCEPTION 'Start backend and apply migrations before seeding'; END IF;
END $$;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
INSERT INTO accounts (id,email,password_hash,role,display_name,farm_name,locality) VALUES
 ('a5000000-0000-4000-8000-000000000001','demo-farmer@krushisetu.invalid',crypt('local-demo-only',gen_salt('bf')),'FARMER','Demo Farmer','Demo Farm','Demo Village'),
 ('a5000000-0000-4000-8000-000000000002','demo-consumer@krushisetu.invalid',crypt('local-demo-only',gen_salt('bf')),'CONSUMER','Demo Consumer',NULL,'Demo Community'),
 ('a5000000-0000-4000-8000-000000000003','demo-coordinator@krushisetu.invalid',crypt('local-demo-only',gen_salt('bf')),'COORDINATOR','Demo Coordinator',NULL,'Demo Community');
INSERT INTO harvest_lots (id,farmer_id,product_id,quantity,unit,harvest_date,grade,price_per_unit,created_at,reviewed_by,reviewed_at) VALUES
 ('a5000000-0000-4000-8000-000000000004','a5000000-0000-4000-8000-000000000001','a3000000-0000-4000-8000-000000000001',50,'KG',(now() AT TIME ZONE 'Asia/Kolkata')::date + 3,'A',25.50,now(),'a5000000-0000-4000-8000-000000000003',now());
INSERT INTO community_offers (id,lot_id,coordinator_id,quantity,community,pickup_location,order_deadline,pickup_start,pickup_end,created_at) VALUES
 ('a5000000-0000-4000-8000-000000000005','a5000000-0000-4000-8000-000000000004','a5000000-0000-4000-8000-000000000003',40,'Demo ${db}','Demo pickup point',now() + interval '2 days',now() + interval '3 days',now() + interval '3 days 4 hours',now());
INSERT INTO supply_audit_events (id,actor_id,action,subject_id,occurred_at) VALUES
 ('a5000000-0000-4000-8000-000000000006','a5000000-0000-4000-8000-000000000003','LOT_REVIEWED','a5000000-0000-4000-8000-000000000004',now()),
 ('a5000000-0000-4000-8000-000000000007','a5000000-0000-4000-8000-000000000003','OFFER_PUBLISHED','a5000000-0000-4000-8000-000000000005',now());
COMMIT;`;
execFileSync('docker', ['compose', 'exec', '-T', 'db', 'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'krushisetu', '-d', db], { input: sql, stdio: ['pipe', 'inherit', 'inherit'] });
console.log(`Seeded synthetic demo data in ${db}. Accounts: demo-farmer, demo-consumer and demo-coordinator @krushisetu.invalid. Password for each: local-demo-only`);

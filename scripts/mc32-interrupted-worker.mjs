import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(process.argv[2]);
db.exec('BEGIN IMMEDIATE');
db.prepare('INSERT INTO observations VALUES (?, ?, ?, ?, ?, ?)').run(
  'd1',
  's1',
  'heading',
  'e1',
  1,
  'unfinished',
);
console.log('READY');
setInterval(() => {}, 1000);

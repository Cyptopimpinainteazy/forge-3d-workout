'use strict';
const {DatabaseSync}=require('node:sqlite'),path=require('node:path');
const file=process.env.FORGE_DB||path.join(__dirname,'..','.forge-data','accounts.sqlite');
const db=new DatabaseSync(file,{readOnly:true});
console.table(db.prepare('SELECT stage,count FROM funnel ORDER BY stage').all());
console.table(db.prepare('SELECT tier,count(*) AS interested_accounts FROM interests GROUP BY tier ORDER BY tier').all());
db.close();

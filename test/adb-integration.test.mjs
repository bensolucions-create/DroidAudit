// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { createAdb, audit } from '../src/core.mjs';

const exec = promisify(execFile);
const fixture = `#!/usr/bin/env node
const { appendFileSync } = require('node:fs');
const args=process.argv.slice(2);
appendFileSync(process.env.FAKE_ADB_LOG,JSON.stringify(args)+'\\n');
if(args.slice(0,4).join(' ')!=='-H 127.0.0.1 -P 5038') process.exit(2);
let command=args.slice(4).join(' ');
const responses={
'devices -l':'List of devices attached\\nFAKE_SERIAL device transport_id:7\\n',
'-t 7 shell getprop ro.product.manufacturer':'Example',
'-t 7 shell getprop ro.product.model':'Model',
'-t 7 shell getprop ro.build.version.release':'16',
'-t 7 shell getprop ro.build.version.security_patch':'2026-01-01',
'-t 7 shell pm list packages -s --user 0':'package:android\\n',
'-t 7 shell pm list packages -3 --user 0':'package:com.example.app\\n',
'-t 7 shell pm list packages -e --user 0':'package:android\\npackage:com.example.app\\n',
'-t 7 shell pm list packages -d --user 0':'',
'-t 7 shell pm list packages -i --user 0':'package:android installer=null\\npackage:com.example.app installer=com.example.store\\n',
'-t 7 shell dumpsys package com.example.app':'install permissions:\\n  android.permission.INSTALL_PACKAGES: granted=true\\n'};
if(!Object.hasOwn(responses,command)) process.exit(3);
process.stdout.write(responses[command]);
`;
test('subprocess integration enforces fixed command list and local aggregate export', {skip: process.platform==='win32'}, async()=>{
 const dir=await mkdtemp(join(tmpdir(),'droidaudit-test-'));
 const path=join(dir,'adb'), logfile=join(dir,'calls.jsonl');
 const old=process.env.FAKE_ADB_LOG;
 try {
   await writeFile(path,fixture,{mode:0o700});
   process.env.FAKE_ADB_LOG=logfile;
   const adb=await createAdb(path,5038);
   assert.equal((await audit(adb)).inventory.length,2);
   await assert.rejects(adb.inspect('com.test; reboot'));
   await assert.rejects(adb.list('disable-user'));
   await assert.rejects(adb.readProperty('ro.serialno'));
   assert.deepEqual(await adb.inspect('com.example.app'),[{permission:'android.permission.INSTALL_PACKAGES',granted:true}]);
   const calls=(await readFile(logfile,'utf8')).trim().split('\n').map(JSON.parse);
   assert.equal(calls.length,11);
   assert.ok(calls.every(c=>c[0]==='-H' && c[1]==='127.0.0.1'));
   assert.ok(calls.slice(1).every(c=>c[4]==='-t'&&c[5]==='7'&&c[6]==='shell'));
   const cli=new URL('../src/cli.mjs',import.meta.url).pathname;
   await assert.rejects(exec(process.execPath,[cli,'--adb',path,'--port','5038'],{cwd:dir}));
   const out=await exec(process.execPath,[cli,'--adb',path,'--port','5038','--consent','--summary','audit-test.json'],{cwd:dir});
   assert.doesNotMatch(out.stdout,/FAKE_SERIAL/);
   const aggregate=await readFile(join(dir,'audit-test.json'),'utf8');
   assert.doesNotMatch(aggregate,/FAKE_SERIAL|com\.example\.app|Example|Model/);
   await assert.rejects(exec(process.execPath,[cli,'--adb',path,'--port','5038','--consent','--summary','audit-test.json'],{cwd:dir}));
 } finally {
   if(old===undefined) delete process.env.FAKE_ADB_LOG; else process.env.FAKE_ADB_LOG=old;
   await rm(dir,{recursive:true,force:true});
 }
});

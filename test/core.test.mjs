// SPDX-License-Identifier: GPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { selectTransport, parsePackages, validPackage, classify, buildInventory, aggregateReport, inspectPermissions, sanitizeProperty, audit, validPort } from '../src/core.mjs';

const map = (...items) => new Map(items.map(x => [x,null]));
test('only one authorized transport accepted, serial not returned', () => {
  assert.equal(selectTransport('List of devices attached\nFAKE123 device product:test transport_id:3\n'), '3');
  for (const row of ['', 'FAKE123 unauthorized transport_id:3', 'FAKE123 offline transport_id:3',
    'FAKE123 device transport_id:3\nOTHER device transport_id:4', 'emulator-5554 device transport_id:3',
    '127.0.0.1:5555 device transport_id:3', 'x;bad device transport_id:3', 'FAKE123 device transport_id:0'])
    assert.throws(() => selectTransport('List of devices attached\n'+row+'\n'));
});
test('package identifier rejects shell and option injection', () => {
  for(const p of ['--user', 'a;id','a b','a\nreboot','a$(id)','a|id','a../b','a'.repeat(256),'a\x1b', '']) assert.equal(validPackage(p),false);
  for(const p of ['android','com.demo.app','com.Example_Test','__test']) assert.equal(validPackage(p),true);
});
test('port validation', () => {
  for(const p of [0, 65536, 5038.2, '5038', -1]) assert.equal(validPort(p), false);
  assert.equal(validPort(5038), true);
});
test('rejects malformed or duplicated package lines', () => {
  for(const str of ['Error: permission denied','package:x;id','package:abc\npackage:abc','package:abc extra']) assert.throws(()=>parsePackages(str));
  assert.deepEqual([...parsePackages('package:com.test.app\r\npackage:android\n').keys()], ['com.test.app','android']);
  assert.deepEqual([...parsePackages('package:com.test.app installer=null\npackage:android installer=com.example.store',true)], [['com.test.app',null],['android','com.example.store']]);
  assert.throws(()=>parsePackages('package:android installer=bad;id',true));
});
test('inventory reconciles state and source fail-closed', () => {
  const s=map('android'), t=map('com.demo'), e=map('android'), d=map('com.demo'), i=map('android','com.demo');
  assert.equal(buildInventory(s,t,e,d,i).length,2);
  assert.throws(()=>buildInventory(s,t,e,map(),i));
  assert.throws(()=>buildInventory(s,t,e,d,map('android','com.other')));
  assert.throws(()=>buildInventory(s,map('android'),e,d,i));
});
test('unknown and protected components never receive removal recommendations', () => {
  assert.equal(classify('com.unknown').category,'unknown');
  assert.match(classify('co.sitic.pp').category,/protected/);
  assert.match(classify('com.google.android.devicelockcontroller').category,/protected/);
  assert.equal(classify('constructor').category,'unknown');
  assert.equal(classify('com.dti.amx').confidence,'observed_on_one_device');
});
test('export strips package names, installers and device identifiers', () => {
  const r=aggregateReport({device:{serial:'FAKE_SERIAL'}, inventory:buildInventory(map('android'),map('com.secret.app'),map('android'),map('com.secret.app'),map('android','com.secret.app'))});
  const serialized=JSON.stringify(r);
  assert.doesNotMatch(serialized,/FAKE_SERIAL|com\.secret\.app|"packageName"|"installer"/);
  assert.equal(r.counts.total,2);
});
test('only bounded property values accepted', () => {
  assert.equal(sanitizeProperty('Example Model-1\n'),'Example Model-1');
  for(const s of ['abc\x1b[2J','abc\nxyz','abc\u202e','a'.repeat(101),'']) assert.equal(sanitizeProperty(s),null);
});
test('permission parser only includes known grant declarations', () => {
  const raw='requested permissions:\n  android.permission.INSTALL_PACKAGES\ninstall permissions:\n  android.permission.INSTALL_PACKAGES: granted=true\n  android.permission.CAMERA: granted=true\n  userinfo: secret\nUser 0:\n  android.permission.WRITE_SECURE_SETTINGS: granted=true\n';
  assert.deepEqual(inspectPermissions(raw),[{permission:'android.permission.INSTALL_PACKAGES',granted:true}]);
});
test('mock end-to-end audit uses no mutable device methods',async()=>{
 const calls=[]; const result=await audit({
  readProperty:async p=>{calls.push(p);return 'TEST'},list:async k=>{calls.push(k);return k==='system'||k==='enabled'?map('android'):map()},installers:async()=>{calls.push('installers');return map('android')}
 });
 assert.equal(result.inventory.length,1); assert.equal(calls.length,9);
});

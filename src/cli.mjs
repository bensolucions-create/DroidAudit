// SPDX-License-Identifier: GPL-3.0-only
import { writeFile } from 'node:fs/promises';
import { resolve, basename } from 'node:path';
import { audit, aggregateReport, createAdb, validPackage, validPort } from './core.mjs';

const usage = `DroidAudit 0.1.0-alpha.1 — solo lectura / read-only.
Usage: node src/cli.mjs --adb <absolute path> --consent [--port 5038] [--inspect <package>] [--summary <audit-name.json>]
--consent: I own or am authorized to audit the connected device.
Only package metadata and selected permission declarations are read; no device changes.
Local package names may reveal private interests. Do not share the terminal output.`;

function parse(args) {
  const values = { port: 5037 };
  const seen = new Set();
  for (let i=0; i<args.length; i++) {
    const k = args[i];
    if (seen.has(k)) throw Error('Repeated option.');
    seen.add(k);
    if (k === '--consent') { values.consent = true; continue; }
    if (!['--adb','--port','--inspect','--summary'].includes(k) || i+1>=args.length) throw Error('Unknown or incomplete option.');
    const v = args[++i];
    if (v.startsWith('--')) throw Error('Missing option value.');
    if (k === '--port') { if (!/^\d+$/.test(v) || !validPort(Number(v))) throw Error('Invalid port.'); values.port=Number(v); }
    else if (k === '--inspect') { if (!validPackage(v)) throw Error('Invalid package.'); values.inspect=v; }
    else if (k === '--summary') { if (!/^audit-[A-Za-z0-9_-]{1,70}\.json$/.test(v) || basename(v)!==v) throw Error('Summary must be a new audit-name.json in current directory.'); values.summary=v; }
    else values.adb=v;
  }
  if (!values.consent || !values.adb) throw Error('Explicit consent and official adb path required.');
  return values;
}

try {
  const args = process.argv.slice(2);
  if (!args.length || (args.length===1 && args[0]==='--help')) console.log(usage);
  else {
    const config = parse(args);
    console.error('Read-only audit / auditoría de solo lectura. Observations are not malware verdicts. Do not share device inventories; see DISCLAIMER.md.');
    const adb = await createAdb(config.adb, config.port);
    const data = await audit(adb);
    console.log(JSON.stringify(data, null, 2));
    if (config.inspect) {
      if (!data.inventory.some(p => p.packageName === config.inspect)) throw Error('Package was not listed for user 0.');
      console.log(JSON.stringify({packageName: config.inspect, selectedInstallPermissions: await adb.inspect(config.inspect),
        limitation: 'Selected install-time permissions only; no access or behavior inferred.'}, null, 2));
    }
    if (config.summary) {
      await writeFile(resolve(config.summary), JSON.stringify(aggregateReport(data), null, 2)+'\n', {flag:'wx', mode:0o600});
      console.log('Aggregate report saved locally. Review before sharing.');
    }
  }
} catch (error) {
  // Never print raw subprocess stderr, stack traces or user-supplied paths.
  const allowed = new Set(['Repeated option.','Unknown or incomplete option.','Missing option value.','Invalid port.','Invalid package.','Summary must be a new audit-name.json in current directory.','Explicit consent and official adb path required.','Connect exactly one authorized Android device.','Unexpected adb device list.','Device unavailable, unauthorized, emulator, or non-local connection. Use USB.','Package was not listed for user 0.','ADB command failed or timed out. Check device connection and official Platform Tools.','Inconsistent inventories. Device state changed or output incomplete; retry.','Unexpected or duplicate package record. Audit stopped.','Specify an absolute adb path and valid local port.','Select the official adb executable, not a wrapper.']);
  console.error(allowed.has(error.message) ? error.message : 'Audit stopped safely. Check configuration or choose a new summary filename.');
  process.exitCode = 1;
}

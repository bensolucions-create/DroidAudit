// SPDX-License-Identifier: GPL-3.0-only
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { realpath, stat } from 'node:fs/promises';
import { isAbsolute, basename } from 'node:path';

const execute = promisify(execFile);
const pkgPattern = /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*$/;
export const validPackage = name => typeof name === 'string' && name.length <= 255 && pkgPattern.test(name);
export const validPort = port => Number.isInteger(port) && port >= 1024 && port <= 65535;
const transportPattern = /^[1-9][0-9]{0,9}$/;
const properties = Object.freeze(['ro.product.manufacturer', 'ro.product.model', 'ro.build.version.release', 'ro.build.version.security_patch']);
const lists = Object.freeze({ system: '-s', thirdParty: '-3', enabled: '-e', disabled: '-d' });
const catalog = Object.freeze({
  'com.dti.amx': { category: 'commercial_distribution', confidence: 'observed_on_one_device', note: 'Operator commercial distribution candidate; not malware evidence.' },
  'com.facebook.appmanager': { category: 'commercial_support', confidence: 'preliminary', note: 'Meta auxiliary component; dependencies unverified.' },
  'com.facebook.system': { category: 'commercial_support', confidence: 'preliminary', note: 'Meta installer candidate; dependencies unverified.' },
  'com.facebook.services': { category: 'commercial_support', confidence: 'preliminary', note: 'Meta auxiliary component; dependencies unverified.' },
  'com.hihonor.magazine': { category: 'optional_content', confidence: 'preliminary', note: 'Lock-screen content candidate; dependencies unverified.' },
  'com.google.android.adservices.api': { category: 'advertising_infrastructure', confidence: 'preliminary', note: 'Android advertising infrastructure; not evidence of displayed ads.' },
  'co.sitic.pp': { category: 'protected_operator_component', confidence: 'observed_on_one_device', note: 'Operator privileged component. Do not interfere with financing or security controls.' },
  'com.google.android.devicelockcontroller': { category: 'protected_security_component', confidence: 'preliminary', note: 'Device security/management component.' },
  'com.android.devicelockcontroller': { category: 'protected_security_component', confidence: 'preliminary', note: 'Device security/management component.' }
});
export function classify(name) {
  if (!validPackage(name)) throw Error('Invalid package identifier.');
  if (Object.hasOwn(catalog, name)) return { ...catalog[name] };
  return { category: 'unknown', confidence: 'unverified', note: 'No classification; no safety recommendation.' };
}

// Strict parsers; never report device serials or raw adb stderr.
export function selectTransport(output) {
  const rows = output.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  if (rows.shift() !== 'List of devices attached') throw Error('Unexpected adb device list.');
  if (rows.length !== 1) throw Error('Connect exactly one authorized Android device.');
  const match = rows[0].match(/^(\S+)\s+device\b.*\btransport_id:([1-9][0-9]{0,9})(?:\s|$)/);
  if (!match || /^emulator-/i.test(match[1]) || !/^[A-Za-z0-9_-]+$/.test(match[1]) || /(?:^|\s)tcp:/.test(rows[0]))
    throw Error('Device unavailable, unauthorized, emulator, or non-local connection. Use USB.');
  return match[2];
}

export function parsePackages(output, withInstaller = false) {
  const result = new Map();
  for (const line of output.split(/\r?\n/).map(l => l.trim()).filter(Boolean)) {
    const m = withInstaller ? /^package:(\S+)\s+installer=(\S+)$/.exec(line) : /^package:(\S+)$/.exec(line);
    if (!m || !validPackage(m[1]) || (withInstaller && m[2] !== 'null' && !validPackage(m[2])) || result.has(m[1]))
      throw Error('Unexpected or duplicate package record. Audit stopped.');
    result.set(m[1], withInstaller && m[2] !== 'null' ? m[2] : null);
  }
  return result;
}

export function buildInventory(system, thirdParty, enabled, disabled, installers) {
  const total = new Set([...system.keys(), ...thirdParty.keys()]);
  if (!total.size || total.size !== system.size + thirdParty.size || total.size !== enabled.size + disabled.size ||
      total.size !== installers.size || [...total].some(p => enabled.has(p) === disabled.has(p) || !installers.has(p)))
    throw Error('Inconsistent inventories. Device state changed or output incomplete; retry.');
  return [...total].sort().map(packageName => ({
    packageName, source: system.has(packageName) ? 'system' : 'third_party',
    state: enabled.has(packageName) ? 'enabled' : 'disabled',
    installer: installers.get(packageName), ...classify(packageName)
  }));
}

export function sanitizeProperty(raw) {
  // Strip control characters including escape sequences, directionality and newlines.
  const s = raw.trim();
  if (!s || s.length > 100 || !/^[\p{L}\p{N} ._+()\-]+$/u.test(s)) return null;
  return s;
}

export function inspectPermissions(output) {
  const result = new Map();
  let inInstall = false;
  for (const line of output.split(/\r?\n/)) {
    if (/^\s*Hidden system packages:/.test(line)) break;
    if (/^\s*install permissions:\s*$/.test(line)) { inInstall = true; continue; }
    if (/^\s*(?:User \d+:|runtime permissions:|requested permissions:)/.test(line)) { inInstall = false; continue; }
    if (!inInstall) continue;
    //  Allow only a fixed vocabulary, not arbitrary strings from the device.
    const m = /^\s*(android\.permission\.[A-Z_]+): granted=(true|false)\s*$/.exec(line);
    if (m && privileged.has(m[1])) result.set(m[1], m[2] === 'true');
  }
  return [...result].sort(([a],[b]) => a.localeCompare(b)).map(([permission, granted]) => ({ permission, granted }));
}
const privileged = new Set([
  'android.permission.INSTALL_PACKAGES', 'android.permission.WRITE_SECURE_SETTINGS',
  'android.permission.QUERY_ALL_PACKAGES', 'android.permission.READ_PRIVILEGED_PHONE_STATE',
  'android.permission.MODIFY_PHONE_STATE', 'android.permission.START_ACTIVITIES_FROM_BACKGROUND',
  'android.permission.RECEIVE_BOOT_COMPLETED', 'android.permission.ACCESS_ADSERVICES_AD_ID',
  'android.permission.ACCESS_ADSERVICES_ATTRIBUTION'
]);

// Public API exposes fixed read-only operations only. The shell invocation
// receives no unvalidated user input; all dynamic names use the package grammar.
export async function createAdb(adbPath, port = 5037) {
  if (!isAbsolute(adbPath) || !validPort(port)) throw Error('Specify an absolute adb path and valid local port.');
  const executable = await realpath(adbPath);
  if (!/^adb(?:\.exe)?$/i.test(basename(executable)) || !(await stat(executable)).isFile())
    throw Error('Select the official adb executable, not a wrapper.');
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (/^(ADB_SERVER_SOCKET|ANDROID_ADB_SERVER_ADDRESS|ANDROID_ADB_SERVER_PORT)$/i.test(key)) delete env[key];
  async function run(args) {
    try {
      const { stdout } = await execute(executable, ['-H', '127.0.0.1', '-P', String(port), ...args], {
        shell: false, windowsHide: true, timeout: 30000, maxBuffer: 8 * 1024 * 1024,
        encoding: 'utf8', env
      });
      return stdout;
    } catch { throw Error('ADB command failed or timed out. Check device connection and official Platform Tools.'); }
  }
  const transport = selectTransport(await run(['devices', '-l']));
  if (!transportPattern.test(transport)) throw Error('Invalid transport.');
  const shell = args => run(['-t', transport, 'shell', ...args]);
  return Object.freeze({
    async readProperty(name) {
      if (!properties.includes(name)) throw Error('Unsupported property.');
      return sanitizeProperty(await shell(['getprop', name]));
    },
    async list(kind) {
      if (!Object.hasOwn(lists, kind)) throw Error('Unsupported package list.');
      return parsePackages(await shell(['pm','list','packages',lists[kind],'--user','0']));
    },
    async installers() { return parsePackages(await shell(['pm','list','packages','-i','--user','0']), true); },
    async inspect(name) {
      if (!validPackage(name)) throw Error('Invalid package identifier.');
      return inspectPermissions(await shell(['dumpsys','package',name]));
    }
  });
}
export async function audit(adb) {
  const device = {};
  for (const p of properties) device[p] = await adb.readProperty(p);
  const system = await adb.list('system'), thirdParty = await adb.list('thirdParty');
  const enabled = await adb.list('enabled'), disabled = await adb.list('disabled');
  const inventory = buildInventory(system, thirdParty, enabled, disabled, await adb.installers());
  return { device, inventory };
}
export function aggregateReport({inventory}) {
  const categories = Object.create(null);
  for (const item of inventory) categories[item.category] = (categories[item.category] ?? 0) + 1;
  return { formatVersion: 1, scope: 'user_0_read_only', counts: {
    total: inventory.length, system: inventory.filter(p => p.source === 'system').length,
    thirdParty: inventory.filter(p => p.source === 'third_party').length,
    enabled: inventory.filter(p => p.state === 'enabled').length,
    disabled: inventory.filter(p => p.state === 'disabled').length, categories
  }, disclaimer: 'Aggregated observations, not a malware verdict or proof of safe removal.' };
}
